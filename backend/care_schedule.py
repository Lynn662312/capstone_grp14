"""Circle scheduling with explicit submissions and immutable published revisions."""

from collections import defaultdict
from datetime import date, datetime, timedelta, timezone
import hashlib
import json
import re
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field, model_validator
from sqlalchemy import ForeignKey, JSON, String, UniqueConstraint, or_, select
from sqlalchemy.orm import Mapped, mapped_column

from backend.transactions import locked_row, write_transaction


TIMEZONE = 'Asia/Kuala_Lumpur'
LOCAL_TZ = timezone(timedelta(hours=8), name=TIMEZONE)
MAX_DAYS = 31
MAX_SLOTS = 8
MAX_SHIFTS = MAX_DAYS * MAX_SLOTS
Clock = Annotated[str, Field(pattern=r'^(?:(?:[01]\d|2[0-3]):[0-5]\d|24:00)$')]


def today_local():
    return datetime.now(LOCAL_TZ).date()


def days_between(start, end):
    return (start + timedelta(days=i) for i in range((end - start).days + 1))


class ScheduleRange(BaseModel):
    start: date
    end: date

    @model_validator(mode='after')
    def valid_range(self):
        if not 0 <= (self.end - self.start).days < MAX_DAYS:
            raise ValueError('Choose a date range of 1 to 31 days.')
        return self


class Slot(BaseModel):
    start_time: Clock
    end_time: Clock

    @model_validator(mode='after')
    def ordered_slot(self):
        if self.start_time >= self.end_time:
            raise ValueError('Shift end time must be after start time on the same day.')
        return self


class DatedSlot(Slot):
    date: date


class AssignedShift(DatedSlot):
    member_id: int = Field(gt=0)


class AvailabilityPreviewIn(ScheduleRange):
    text: str = Field(min_length=1, max_length=1600)


class AvailabilityIn(ScheduleRange):
    blocks: list[DatedSlot] = Field(max_length=MAX_SHIFTS)
    confirm: Literal[True]

    @model_validator(mode='after')
    def verify_block_dates(self):
        if any(not self.start <= block.date <= self.end for block in self.blocks):
            raise ValueError('An unavailable period is outside the selected date range.')
        return self


class PlanPreviewIn(ScheduleRange):
    slots: list[Slot] = Field(min_length=1, max_length=MAX_SLOTS)
    base_plan_id: int | None = Field(default=None, gt=0)
    replan_dates: list[date] = Field(default_factory=list, max_length=MAX_DAYS)

    @model_validator(mode='after')
    def verify_plan_scope(self):
        ordered = sorted(self.slots, key=lambda slot: slot.start_time)
        if any(left.end_time > right.start_time for left, right in zip(ordered, ordered[1:])):
            raise ValueError('Scheduling slots must not overlap.')
        if bool(self.base_plan_id) != bool(self.replan_dates):
            raise ValueError('Partial replanning requires a published plan and one or more dates.')
        if any(not self.start <= day <= self.end for day in self.replan_dates):
            raise ValueError('A replan date is outside the selected date range.')
        self.slots = ordered
        self.replan_dates = sorted(set(self.replan_dates))
        return self


class PlanPublishIn(PlanPreviewIn):
    shifts: list[AssignedShift] = Field(max_length=MAX_SHIFTS)
    confirm: Literal[True]


WEEKDAYS = (
    ('monday', 'mon', 'isnin', '周一', '週一', '星期一', '礼拜一'),
    ('tuesday', 'tue', 'selasa', '周二', '週二', '星期二', '礼拜二'),
    ('wednesday', 'wed', 'rabu', '周三', '週三', '星期三', '礼拜三'),
    ('thursday', 'thu', 'khamis', '周四', '週四', '星期四', '礼拜四'),
    ('friday', 'fri', 'jumaat', '周五', '週五', '星期五', '礼拜五'),
    ('saturday', 'sat', 'sabtu', '周六', '週六', '星期六', '礼拜六'),
    ('sunday', 'sun', 'ahad', '周日', '週日', '周天', '星期日', '星期天', '礼拜天'),
)
DAY_PARTS = {
    'morning|pagi|上午|早上': ('06:00', '12:00'),
    'afternoon|petang|下午': ('12:00', '18:00'),
    'evening|night|malam|晚上|夜间|夜間': ('18:00', '24:00'),
}
RELATIVE_DATES = {
    'today|hari ini|今天': 0,
    'tomorrow|esok|明天': 1,
    'day after tomorrow|lusa|后天|後天': 2,
}
CN_HOURS = dict(zip('零一二两兩三四五六七八九十', (0, 1, 2, 2, 2, 3, 4, 5, 6, 7, 8, 9, 10)))
HOUR = r'(?:\d{1,2}|[零一二两兩三四五六七八九十]{1,3})'
CLOCK_TEXT = rf'(?:上午|早上|下午|晚上)?\s*{HOUR}(?:[:：]\d{{2}}|点半|點半|点|點|时|時)?\s*(?:am\b|pm\b|pagi\b|petang\b|malam\b)?'
RANGE_TEXT = re.compile(rf'(?<!\d)({CLOCK_TEXT})\s*(?:[-–—~～]|到|至|\bto\b|\bhingga\b|\bsampai\b)\s*({CLOCK_TEXT})(?!\d)', re.I)
ABSOLUTE_DATE = re.compile(r'(?<!\d)\d{4}-\d{2}-\d{2}(?!\d)')
DATE_RANGE_LINK = re.compile(r'\s*(?:[-–—~～]|to|through|hingga|sampai|到|至)\s*')


def has_phrase(text, phrases):
    return re.search(rf'(?<![a-z])(?:{phrases})(?![a-z])', text) is not None


def dates_in_clause(clause, start, end, today):
    explicit = list(ABSOLUTE_DATE.finditer(clause))
    if explicit:
        try:
            dates = [date.fromisoformat(match[0]) for match in explicit]
        except ValueError:
            return set()
        if len(dates) == 2 and DATE_RANGE_LINK.fullmatch(clause[explicit[0].end():explicit[1].start()]):
            return set(days_between(*dates)) if start <= dates[0] <= dates[1] <= end else set()
        return set(dates)
    for phrases, offset in reversed(list(RELATIVE_DATES.items())):
        if has_phrase(clause, phrases):
            return {today + timedelta(days=offset)}
    if has_phrase(clause, 'weekdays?|hari bekerja|工作日|平日'):
        return {day for day in days_between(start, end) if day.weekday() < 5}
    if has_phrase(clause, 'weekends?|hujung minggu|周末|週末'):
        return {day for day in days_between(start, end) if day.weekday() >= 5}
    weekday_occurrences = sorted((match.start(), match.end(), index)
                                 for index, aliases in enumerate(WEEKDAYS)
                                 if (match := re.search(rf'(?<![a-z])(?:{"|".join(aliases)})(?![a-z])', clause)))
    weekdays = {index for _, _, index in weekday_occurrences}
    if len(weekday_occurrences) == 2:
        (_, first_end, first), (second_start, _, second) = weekday_occurrences
        if DATE_RANGE_LINK.fullmatch(clause[first_end:second_start]):
            weekdays = {(first + offset) % 7 for offset in range((second - first) % 7 + 1)}
    days = {day for day in days_between(start, end) if day.weekday() in weekdays}
    recurring = has_phrase(clause, 'every|each|setiap|每周|每週|每星期')
    if recurring or len(days) == len(weekdays):
        return days
    return set()


def parse_clock(raw, inherited=''):
    raw = raw.strip()
    hour_text = re.search(HOUR, raw).group()
    if hour_text.isascii():
        hour = int(hour_text)
    elif '十' in hour_text and len(hour_text) > 1:
        tens, ones = hour_text.split('十', 1)
        hour = CN_HOURS.get(tens, 1) * 10 + CN_HOURS.get(ones, 0)
    else:
        hour = CN_HOURS.get(hour_text, -1)
    minutes = re.search(r'[:：](\d{2})', raw)
    minute = int(minutes[1]) if minutes else (30 if '半' in raw else 0)
    meridiem = re.search(r'am\b|pm\b|上午|早上|下午|晚上|pagi\b|petang\b|malam\b', raw)
    marker = meridiem[0] if meridiem else inherited
    if marker and 1 <= hour <= 12:
        hour = (hour % 12) + (12 if marker in ('pm', '下午', '晚上', 'petang', 'malam') else 0)
    if not (0 <= hour < 24 and 0 <= minute < 60 or hour == 24 and minute == 0):
        return None, ''
    return f'{hour:02d}:{minute:02d}', meridiem[0] if meridiem else ''


def periods_in_clause(clause):
    ranges = list(RANGE_TEXT.finditer(ABSOLUTE_DATE.sub(' ', clause)))
    if ranges:
        periods = []
        for match in ranges:
            start, start_marker = parse_clock(match[1])
            end, end_marker = parse_clock(match[2], inherited=start_marker)
            if not start_marker and end_marker in ('pm', 'petang', 'malam', '下午', '晚上'):
                alternate, _ = parse_clock(match[1], inherited=end_marker)
                if alternate and end and alternate < end:
                    start = alternate
            if not start or not end or start >= end:
                return []
            periods.append((start, end))
        return periods
    if has_phrase(clause, 'all day|whole day|sepanjang hari|全天|一整天|整天'):
        return [('00:00', '24:00')]
    return [period for phrases, period in DAY_PARTS.items() if has_phrase(clause, phrases)]


DATE_MARKER = '|'.join(alias for aliases in WEEKDAYS for alias in aliases) + '|今天|明天|后天|today|tomorrow|esok|lusa|\\d{4}-\\d{2}-\\d{2}'
CLAUSE_CONNECTOR = re.compile(rf'[,，、]|\s+(?:and|dan)\s+|和(?=\s*(?:{DATE_MARKER}))', re.I)


def availability_clauses(text):
    for sentence in re.split(r'[;；。\n]+', text):
        start = 0
        for match in CLAUSE_CONNECTOR.finditer(sentence):
            if periods_in_clause(sentence[start:match.start()].casefold()) and re.match(
                rf'\s*(?:on\s+)?(?:{DATE_MARKER})(?![a-z])', sentence[match.end():], re.I,
            ):
                yield sentence[start:match.start()].strip()
                start = match.end()
        yield sentence[start:].strip()


def parse_availability(data: AvailabilityPreviewIn, today=None):
    today = today or today_local()
    blocks = set()
    unparsed = []
    for original in availability_clauses(data.text):
        clause = original.casefold()
        if not clause:
            continue
        if re.fullmatch(r'(?:none|no unavailable periods?|no conflicts?|tiada halangan|没有不可用时间|没有冲突)[.!！。]*', clause):
            continue
        dates = dates_in_clause(clause, data.start, data.end, today)
        periods = periods_in_clause(clause)
        if not dates or not periods or any(not data.start <= day <= data.end for day in dates):
            unparsed.append(original)
            continue
        if has_phrase(clause, r"i am free|i'm free|saya lapang|有空|有空闲") or re.search(r'(?<!not )\bavailable\b', clause):
            unparsed.append(original)
            continue
        candidate = {(day.isoformat(), start, end) for day in dates for start, end in periods}
        if len(blocks | candidate) > MAX_SHIFTS:
            unparsed.append(original)
            continue
        blocks.update(candidate)
    return {'timezone': TIMEZONE, 'start': data.start.isoformat(), 'end': data.end.isoformat(),
            'blocks': [dict(date=day, start_time=start, end_time=end) for day, start, end in sorted(blocks)],
            'unparsed': unparsed}


def clock_minutes(clock):
    hour, minute = (int(part) for part in clock.split(':'))
    return hour * 60 + minute


def slot_key(item):
    return item['date'], item['start_time'], item['end_time']


def issue_for(slot, kind, message, member_id=None):
    issue = {'date': slot[0], 'start_time': slot[1], 'end_time': slot[2], 'kind': kind, 'message': message}
    if member_id is not None:
        issue['member_id'] = member_id
    return issue


class ScheduleService:
    def __init__(self, backend):
        self.backend = backend

        class AvailabilityDay(backend.Base):
            __tablename__ = 'care_availability_days'
            circle_id: Mapped[int] = mapped_column(ForeignKey('circles.id'), primary_key=True)
            member_id: Mapped[int] = mapped_column(ForeignKey('users.id'), primary_key=True)
            day: Mapped[str] = mapped_column(String(10), primary_key=True)
            blocks: Mapped[list] = mapped_column(JSON)

        class PublishedPlan(backend.Base):
            __tablename__ = 'care_schedule_plans'
            __table_args__ = (UniqueConstraint('circle_id', 'content_key', name='uq_schedule_plan_content'),)
            id: Mapped[int] = mapped_column(primary_key=True)
            circle_id: Mapped[int] = mapped_column(ForeignKey('circles.id'), index=True)
            published_by: Mapped[int] = mapped_column(ForeignKey('users.id'))
            start: Mapped[str] = mapped_column(String(10))
            end: Mapped[str] = mapped_column(String(10))
            slots: Mapped[list] = mapped_column(JSON)
            shifts: Mapped[list] = mapped_column(JSON)
            replan_dates: Mapped[list] = mapped_column(JSON)
            base_plan_id: Mapped[int | None] = mapped_column(ForeignKey('care_schedule_plans.id'), nullable=True)
            content_key: Mapped[str] = mapped_column(String(64))
            created_at: Mapped[str] = mapped_column(String(40))

        self.AvailabilityDay = AvailabilityDay
        self.PublishedPlan = PublishedPlan

    def members(self, db, circle, user):
        self.backend.agent_member(db, circle.id, user)
        Membership, User = self.backend.Membership, self.backend.User
        now_utc = datetime.now(timezone.utc).replace(tzinfo=None)
        rows = db.execute(select(User.id, User.name, Membership.role)
                          .join(Membership, Membership.user_id == User.id)
                          .where(Membership.circle_id == circle.id,
                                 or_(Membership.expires_at.is_(None), Membership.expires_at > now_utc))
                          .order_by(User.id))
        return {row.id: {'id': row.id, 'name': row.name, 'role': row.role} for row in rows}

    def availability(self, db, circle_id, members, start, end):
        Day = self.AvailabilityDay
        rows = db.scalars(select(Day).where(Day.circle_id == circle_id, Day.member_id.in_(members),
                                           Day.day >= start, Day.day <= end).order_by(Day.day, Day.member_id))
        return {(row.member_id, row.day): row.blocks for row in rows}

    def lock_circle(self, db, circle):
        Circle = self.backend.Circle
        if locked_row(db, Circle, Circle.id == circle.id) is None:
            raise HTTPException(404, 'Care circle not found.')

    def preview_availability(self, db, circle, user, data):
        self.backend.agent_member(db, circle.id, user)
        return parse_availability(data)

    def confirm_availability(self, db, circle, user, data, *, touched_days=None, reviewed_blocks=None):
        self.backend.agent_member(db, circle.id, user)
        self.lock_circle(db, circle)
        by_day = defaultdict(set)
        for block in data.blocks:
            by_day[block.date].add((block.start_time, block.end_time))
        Day = self.AvailabilityDay
        confirmed = []
        days = days_between(data.start, data.end) if touched_days is None else sorted(touched_days)
        for day in days:
            key = day.isoformat()
            blocks = [{'date': key, 'start_time': start, 'end_time': end} for start, end in sorted(by_day[day])]
            current = db.get(Day, (circle.id, user.id, key))
            saved_blocks = current.blocks if current is not None else None
            if reviewed_blocks is not None and saved_blocks != reviewed_blocks.get(key) and saved_blocks != blocks:
                raise HTTPException(409, 'Your availability changed after this draft was prepared. Review the latest hours and prepare a new draft.')
            if current is None:
                db.add(Day(circle_id=circle.id, member_id=user.id, day=key, blocks=blocks))
            elif current.blocks != blocks:
                current.blocks = blocks
            confirmed.append({'date': key, 'member_id': user.id, 'blocks': blocks})
        db.flush()
        return {'timezone': TIMEZONE, 'start': data.start.isoformat(), 'end': data.end.isoformat(),
                'availability': confirmed}

    @staticmethod
    def slots_for(start, end, slots):
        return [(day.isoformat(), slot['start_time'], slot['end_time'])
                for day in days_between(date.fromisoformat(start), date.fromisoformat(end)) for slot in slots]

    @staticmethod
    def conflict_for(member_id, slot, members, availability):
        day, start, end = slot
        if member_id not in members:
            return issue_for(slot, 'not_member', 'This caregiver is outside the care circle.', member_id)
        if (member_id, day) not in availability:
            return issue_for(slot, 'unconfirmed', 'This caregiver has not submitted availability for this day.', member_id)
        if any(start < block['end_time'] and block['start_time'] < end for block in availability[(member_id, day)]):
            return issue_for(slot, 'unavailable', 'This shift overlaps the caregiver’s confirmed unavailable time.', member_id)
        return None

    def issues_for(self, start, end, slots, shifts, members, availability):
        expected = set(self.slots_for(start, end, slots))
        seen = set()
        issues = []
        for shift in shifts:
            key = slot_key(shift)
            if key not in expected:
                issues.append(issue_for(key, 'invalid_slot', 'This assignment is outside the requested slots.'))
                continue
            if key in seen:
                issues.append(issue_for(key, 'duplicate_slot', 'This slot has more than one assignment.'))
            seen.add(key)
            conflict = self.conflict_for(shift['member_id'], key, members, availability)
            if conflict:
                issues.append(conflict)
        for key in sorted(expected - seen):
            issues.append(issue_for(key, 'gap', 'This slot has no assigned caregiver.'))
        return issues

    def relevant_plans(self, db, circle, start, end):
        Plan = self.PublishedPlan
        return list(db.scalars(select(Plan).where(Plan.circle_id == circle.id, Plan.start <= end, Plan.end >= start)
                               .order_by(Plan.id.desc())))

    def plan_context(self, db, circle, user, data):
        members = self.members(db, circle, user)
        start, end = data.start.isoformat(), data.end.isoformat()
        slots = [slot.model_dump() for slot in data.slots]
        availability = self.availability(db, circle.id, members, start, end)
        replan_dates = [day.isoformat() for day in data.replan_dates]
        plans = self.relevant_plans(db, circle, start, end)
        base = None
        if data.base_plan_id:
            base = next((plan for plan in plans if plan.id == data.base_plan_id), None)
            if base is None:
                raise HTTPException(404, 'Published plan not found in this care circle.')
            if base.start != start or base.end != end or base.slots != slots:
                raise HTTPException(422, 'Partial replanning must keep the original date range and slots.')
            if next(plan for plan in plans if (plan.start, plan.end) == (start, end)).id != base.id:
                raise HTTPException(409, 'A newer plan exists. Refresh it before replanning.')
        if any((plan.start, plan.end) != (start, end) for plan in plans):
            raise HTTPException(409, 'This date range overlaps a published plan. Choose different dates or open that plan.')
        return members, availability, start, end, slots, replan_dates, base

    def preview_plan(self, db, circle, user, data):
        members, availability, start, end, slots, replanned, base = self.plan_context(db, circle, user, data)
        fixed = [shift for shift in base.shifts if shift['date'] not in replanned] if base else []
        minutes = defaultdict(int)
        assignments = defaultdict(int)
        for shift in fixed:
            member_id = shift['member_id']
            minutes[member_id] += clock_minutes(shift['end_time']) - clock_minutes(shift['start_time'])
            assignments[member_id] += 1
        shifts = list(fixed)
        for index, key in enumerate(self.slots_for(start, end, slots)):
            if base and key[0] not in replanned:
                continue
            rotation = list(members)
            offset = index % max(1, len(rotation))
            rotation = rotation[offset:] + rotation[:offset]
            candidates = (member for member in rotation if self.conflict_for(member, key, members, availability) is None)
            member_id = min(candidates, key=lambda member: (minutes[member], assignments[member]), default=None)
            if member_id is None:
                continue
            shifts.append({'date': key[0], 'start_time': key[1], 'end_time': key[2], 'member_id': member_id})
            minutes[member_id] += clock_minutes(key[2]) - clock_minutes(key[1])
            assignments[member_id] += 1
        return self.result(start, end, slots, shifts, replanned, data.base_plan_id, members, availability)

    def result(self, start, end, slots, shifts, replanned, base_id, members, availability):
        shifts = sorted(shifts, key=slot_key)
        return {'timezone': TIMEZONE, 'start': start, 'end': end, 'slots': slots, 'shifts': shifts,
                'base_plan_id': base_id, 'replan_dates': replanned,
                'issues': self.issues_for(start, end, slots, shifts, members, availability)}

    def published_result(self, plan, members, availability):
        return {'id': plan.id, 'created_at': plan.created_at, **self.result(
            plan.start, plan.end, plan.slots, plan.shifts, plan.replan_dates, plan.base_plan_id, members, availability,
        )}

    def publish_plan(self, db, circle, user, data):
        members = self.members(db, circle, user)
        if members[user.id]['role'] != 'owner':
            raise HTTPException(403, 'Only the care circle owner can publish a plan.')
        self.lock_circle(db, circle)
        shifts = sorted((shift.model_dump(mode='json') for shift in data.shifts), key=slot_key)
        key = hashlib.sha256(json.dumps(data.model_dump(mode='json', exclude={'shifts', 'confirm'}) | {'shifts': shifts},
                                        sort_keys=True).encode()).hexdigest()
        Plan = self.PublishedPlan
        previous = db.scalar(select(Plan).where(Plan.circle_id == circle.id, Plan.content_key == key))
        if previous is not None:
            availability = self.availability(db, circle.id, members, previous.start, previous.end)
            return self.published_result(previous, members, availability)
        members, availability, start, end, slots, replanned, base = self.plan_context(db, circle, user, data)
        if base and [item for item in shifts if item['date'] not in replanned] != [
            item for item in base.shifts if item['date'] not in replanned
        ]:
            raise HTTPException(422, 'Partial replanning cannot change shifts on other dates.')
        result = self.result(start, end, slots, shifts, replanned, data.base_plan_id, members, availability)
        edited_days = set(replanned) if base else {key[0] for key in self.slots_for(start, end, slots)}
        conflicts = [issue for issue in result['issues'] if issue['kind'] != 'gap' and
                     (not base or issue['kind'] == 'invalid_slot' or issue['date'] in edited_days)]
        if conflicts:
            raise HTTPException(409, {'message': 'Resolve conflicting assignments before publishing.', 'issues': conflicts})
        plan = Plan(circle_id=circle.id, published_by=user.id, start=start, end=end, slots=slots, shifts=shifts,
                    base_plan_id=data.base_plan_id, replan_dates=replanned, content_key=key,
                    created_at=datetime.now(LOCAL_TZ).isoformat())
        db.add(plan)
        db.flush()
        return self.published_result(plan, members, availability)

    def overview(self, db, circle, user, start, end):
        members = self.members(db, circle, user)
        plans = self.relevant_plans(db, circle, start, end)
        availability = self.availability(db, circle.id, members, start, end)
        summaries = []
        # Show the most recent revision for each date range, including all of its shifts.
        for plan in {(plan.start, plan.end): plan for plan in reversed(plans)}.values():
            complete = availability if (plan.start, plan.end) == (start, end) else self.availability(
                db, circle.id, members, plan.start, plan.end,
            )
            summaries.append(self.published_result(plan, members, complete))
        return {'timezone': TIMEZONE, 'viewer_id': user.id, 'can_publish': members[user.id]['role'] == 'owner',
                'members': list(members.values()), 'plans': sorted(summaries, key=lambda row: row['id'], reverse=True),
                'availability': [{'member_id': member, 'date': day, 'blocks': blocks}
                                 for (member, day), blocks in availability.items()]}

    def handover(self, db, circle, user, day=None, language='en'):
        self.backend.agent_member(db, circle.id, user)
        day = day or today_local()
        day = date.fromisoformat(day) if isinstance(day, str) else day
        start = date.fromordinal(max(date.min.toordinal(), day.toordinal() - 6))
        Log = self.backend.CareLog
        fields = ('notes', 'medications', 'incidents', 'behaviors', 'meals', 'mood', 'activities')
        rows = db.scalars(select(Log).where(Log.circle_id == circle.id, Log.date <= day.isoformat(),
                                           Log.date >= start.isoformat(),
                                           or_(*(getattr(Log, field) != '' for field in fields)))
                          .order_by(Log.date.desc(), Log.id.desc()).limit(5))
        labels = {
            'en': ('Notes', 'Medication', 'Incidents', 'Behavior', 'Meals', 'Mood', 'Activities'),
            'zh': ('备注', '用药', '异常事件', '行为', '饮食', '情绪', '活动'),
            'ms': ('Nota', 'Ubat', 'Insiden', 'Tingkah laku', 'Makanan', 'Emosi', 'Aktiviti'),
        }
        language = language if language in labels else 'en'
        observations, lines = [], []
        for row in rows:
            values = {key: str(getattr(row, key, '') or '').strip()[:400] for key in fields}
            details = [f'{label}: {values[key]}' for key, label in zip(fields, labels[language]) if values[key]]
            if details:
                observations.append({'id': row.id, 'date': row.date, **values})
                lines.append(f'{row.date} — ' + ' · '.join(details))
        header = {'en': 'Recent caregiver observations', 'zh': '近期照护记录', 'ms': 'Pemerhatian penjaga terkini'}
        empty = {'en': 'No observations are recorded in the past seven days.',
                 'zh': '过去七天没有可交接的照护记录。', 'ms': 'Tiada pemerhatian dalam tujuh hari lalu.'}
        summary = '\n'.join([header[language], *lines]) if lines else empty[language]
        return {'circle_id': circle.id, 'recipient_name': circle.recipient_name, 'date': day.isoformat(),
                'observations': observations, 'summary': summary}


def register_schedule(app, backend=None):
    if backend is None:
        from backend import app as backend

    service = ScheduleService(backend)
    router = APIRouter(prefix='/api/circles/{circle_id}/schedule', tags=['care schedule'])

    def member(circle_id: int, db=Depends(backend.db_session), user=Depends(backend.current_user)):
        return backend.agent_member(db, circle_id, user)

    @router.get('')
    def overview(start: date | None = None, end: date | None = None, circle=Depends(member),
                 db=Depends(backend.db_session), user=Depends(backend.current_user)):
        start = start or today_local()
        end = end or date.fromordinal(min(date.max.toordinal(), start.toordinal() + 6))
        if not 0 <= (end - start).days < MAX_DAYS:
            raise HTTPException(422, 'Choose a date range of 1 to 31 days.')
        return service.overview(db, circle, user, start.isoformat(), end.isoformat())

    @router.post('/availability/preview')
    def preview_availability(data: AvailabilityPreviewIn, circle=Depends(member),
                             db=Depends(backend.db_session), user=Depends(backend.current_user)):
        return service.preview_availability(db, circle, user, data)

    @router.put('/availability')
    def confirm_availability(data: AvailabilityIn, circle=Depends(member),
                             db=Depends(backend.db_session), user=Depends(backend.current_user)):
        with write_transaction(db):
            return service.confirm_availability(db, circle, user, data)

    @router.post('/plan/preview')
    def preview_plan(data: PlanPreviewIn, circle=Depends(member),
                     db=Depends(backend.db_session), user=Depends(backend.current_user)):
        return service.preview_plan(db, circle, user, data)

    @router.post('/plans', status_code=201)
    def publish_plan(data: PlanPublishIn, circle=Depends(member),
                     db=Depends(backend.db_session), user=Depends(backend.current_user)):
        with write_transaction(db):
            return service.publish_plan(db, circle, user, data)

    @router.get('/handover')
    def handover(date: date | None = None, language: Literal['en', 'zh', 'ms'] = 'en',
                 circle=Depends(member), db=Depends(backend.db_session), user=Depends(backend.current_user)):
        return service.handover(db, circle, user, date, language)

    app.include_router(router)
    return service
