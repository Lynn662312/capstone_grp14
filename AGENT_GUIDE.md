# CareBridge Care Assistant Guide / CareBridge 护理助手使用说明

[English](#english) · [中文](#中文)

## English

### The unified assistant on the current website

Click **Assistant** on any page to open the same chat panel. After choosing a
care recipient you can ask about recent status, organise care logs, or plan
shifts. With external AI turned on in the chat panel, the model can turn a
plain-language observation into an editable table. Check the date, medication,
incidents and other fields, confirm to save, then view the entry under
**Patient Status** or **Daily Care Log**.

- **Facility recommendations:** try "Find day care in Kuala Lumpur under
  RM 2,000 a month with at least 4 stars." Results list why each one matches
  and which conditions could be relaxed; opening the map keeps the filters.
- **Scheduling and handover:** try "I'm busy Wednesday afternoon, find someone
  to cover and prepare a handover." After you check and confirm the
  unavailability table, the assistant tries to build a draft roster and a
  summary of recent events for the handover. You can also submit times by hand
  on the schedule page. Publishing or changing a roster is confirmed by the
  circle owner.
- **Memory:** **Assistant memory** lets you view or clear the thread context
  of the last three exchanges (7 days), per-circle medium-term summaries (30
  days), and long-term preferences you chose to save. Clearing memory does not
  affect care logs or rosters.

The sections below keep the background on the earlier demo's knowledge Q&A and
tools. The unified assistant is the current entry point on the website.

### Starting and using it

1. Start PostgreSQL and double-click `start_windows.bat` in the project root.
   If the site is already running, stop the old CareBridge service and start
   it again; open `http://127.0.0.1:8000/` and refresh.
2. Sign in with your own account, or use the Caregiver demo account on the
   page. Choose **Care Assistant** on the left.
3. Type a question in the **Knowledge Assistant**. If the account has one Care
   Circle, care questions are linked to it automatically; with several care
   recipients, name the person or the circle.
4. The model decides from the conversation whether to answer, search the
   tutorials or use a care tool. The separate **Care Assistant** page also lets
   you pick tools and facility filters by hand.
5. Recommendations can be saved and marked **Helpful** or **Not suitable**.
   Feedback is stored only for you and slightly reorders later matching
   results. Tasks need **Confirm and add task**; confirming the same draft
   again does not create a duplicate.
6. From facility results, **Prepare appointment questions** shows contact
   details and suggested questions. It never contacts or books a facility.

Write care logs on the **Daily Care Log** page. Switch between Chinese,
English and Malay at the top right; keyword recognition understands some
Chinese, English and Malay phrasing. Tutorials and logs are shown in their
original language, and tool results are not a full live three-language
translation. In the Knowledge Assistant with external AI on, the model uses the
current question and recent context to decide whether to retrieve care
material, and you can ask it to answer in another language. The interface
language is the default; your latest explicit language request wins. Signed-in
users keep their existing long-term summary. With external AI off, the
assistant falls back to local keyword rules and cannot understand intent
through the model.

### How it works and its limits

- This is a demo agent: the Knowledge Assistant uses the model and context to
  choose among restricted tools, running at most one tool per turn; the
  separate Care Assistant page also supports rule-based routing and manual
  choice. Semantic search needs `EMBEDDING_SEARCH=true` in `.env` plus the
  BGE-M3 model and vectors prepared as described in `EMBEDDING.md`. Care
  Circle logs stay local by default; when the user explicitly asks to
  translate a given date, that entry's displayed fields are sent to the
  configured AI. When using an external model, note the data-sharing notice
  on the page.
- When a Care Circle is chosen, the server checks that the current user is a
  member. Up to the 3 most recent logs feed need detection and tutorial
  retrieval; log viewing uses up to 5, and comparison up to the latest 30.
  Summaries quote recent content; they are not model-generated or clinical
  summaries. A comparison shows how many logs in each of two 7-day windows
  mention a keyword, which is not the number of episodes or a medical trend.
- Facilities are filtered by city, type and care stage in the existing data.
  Suggested service types come from keyword matching and do not imply a
  diagnosis or medical suitability. The demo facilities are fictional and must
  not be used for real referrals; real facilities must be entered and verified
  separately.
- Tutorials and sources have not been professionally reviewed and must not be
  used for diagnosis, prescriptions or individual treatment. Source links
  depend on the existing tutorial data.
- Saved items, feedback and task drafts are stored in the current database;
  new tables are created automatically at startup. When sharing the project,
  keep `.env`, keys, real care logs and local databases out of Git. Others
  need their own PostgreSQL setup and vector import; see `POSTGRESQL.md` and
  `EMBEDDING.md`.
- Key API tests: run `.venv\Scripts\python.exe -m pytest backend/tests/test_api.py -q`
  from the project root. Tests use a separate temporary SQLite database and do
  not write to your PostgreSQL.

### Knowledge Assistant: linking care data automatically

The Knowledge Assistant does not require choosing a fictional patient, Care
Circle or AI mode. After sign-in, if the account has one Care Circle, care
questions automatically use that circle's care stage and up to three recent
logs for local tutorial retrieval; existing general chat and long-term
summaries continue to be used. If the account has several Care Circles, name
the care recipient or circle in the question; only a single unique match is
searched, and if it is unclear the assistant asks first rather than mixing
records. To keep different people's conversations apart, accounts with several
care recipients do not use general recent chat as personal care context on
this path; a named person can use their own long-term summary. Signed-out
users, or users without a Care Circle, get general material.

User accounts store name, email and role. Care recipient profiles hold name,
care stage, and optionally age, background and care needs; a fuller diagnosis
history is not modelled yet. The meal, behaviour, activity, vital-sign and
note fields of care logs can be used for local retrieval, and care logs are
not sent to the external model by default. When the user explicitly asks to
translate the log for a specific date, that entry's displayed fields are sent
to the external model. The user's questions, chat, summaries and retrieved
tutorial passages may be sent to the configured AI provider.

### Multi-turn decisions and tools (update)

The Knowledge Assistant sends the configured model the current message, up to
six recent chat messages and any saved summary. Using that context, the model
chooses to chat directly, translate the previous answer, retrieve care
tutorials or call a care tool. Language switching has no fixed keyword
routing: the model decides, and when translating it also receives the recent
conversation, the current request and the summary. A translated answer keeps
the previous answer's sources and says they were not retrieved again; if the
model's output is cut off by length, the API returns an error instead of a
partial translation.

Local tools the model can call automatically: care logs, care-log summary,
two-week mention comparison, need-keyword detection, facility filtering and
task drafts. Care questions use local BGE-M3 tutorial retrieval. Facility
results can continue to appointment questions, saving and feedback. Log and
task drafts are written to real records only after the user confirms. Each
turn runs at most one tool automatically; this is not unlimited planning, and
you continue through follow-up questions. The model can pick the wrong tool or
explain incompletely, so check the actual result.

The model receives the messages the user wrote and any existing conversation
summary. To protect data, patient background and care logs read from the
database are used locally for tools or retrieval and are not automatically
passed to the model as tool results. When the user explicitly asks to
translate the log for a specific date, that entry's displayed fields are sent
to the configured external AI. Log tools show their results directly to the
authorised family. So the model cannot claim to have read the full record, and
it cannot reason freely about database fields it was never sent. For accounts
with several care recipients, personal care tools ask for a name when the
person is unclear.

Care tool results are stored separately across turns. If the user then asks
"say it in Chinese" or "show that result again", the assistant keeps the
original readable tool result and re-checks Care Circle permission. Field names
and detected keywords can follow the answer language, but the stored log text
stays in its original language and is not sent to the external model for
translation. A displayed chat summary is not the log text itself, so
translating the wording around it does not translate the log. Drafts for write
actions such as tasks are not carried along again as read-only results.

When the user explicitly asks "translate the care log for YYYY-MM-DD into
Chinese / English / Malay", the model can choose the log-translation tool. The
server looks up only one entry on that date in a Care Circle the user belongs
to, sends that entry's non-empty displayed fields to the configured external
AI, and shows the translation with the expandable original, without changing
the entry. If nothing is found, several entries share the date (add #entry
number in the question), access is denied, or the translation is invalid, no
guessed result is shown. A general "say it in Chinese" still only changes the
answer language or replays local records; it does not send database records
for translation.

When the previous result was a care log, the family can follow up with "and
meals?" or "and mood?". The model picks the log tool and the matching field
from the conversation; the page shows only the filled-in content from the five
most recent entries and says clearly when nothing was recorded. The original
records are still processed locally and are not sent to the model for this.
For care-method questions such as "how should I handle meals", the model can
switch to tutorial retrieval.

If the external AI received tutorials but keeps returning empty or incomplete
content, the website says clearly that the AI could not answer fully and keeps
the retrieved source excerpts; those excerpts must not be mistaken for
personalised advice generated by the model. Loading local BGE-M3 the first
time can take extra time.

### Clearing the chat and follow-up questions

Choose **Clear chat** at the top of the Knowledge Assistant and confirm. This
clears the chat messages in the current browser session and deletes that
session's follow-up counter. As originally required, saved long-term summaries
and care logs are not cleared, and new conversations after sign-in may still
use the summary. Chats in other browsers or accounts are not affected.

When the model judges that information needed to answer is missing, it can ask
one follow-up question at a time. The same question in the same session gets
at most three follow-ups; if the reply after the third is still not enough,
the system says it cannot answer reliably for now. The counter resets when the
model decides it can answer or detects that the user clearly moved to a new
question. Emergency notices take priority. Whether information is sufficient,
and whether the question changed, is still the model's judgement and can be
wrong; the limit itself is counted by the server, not left to the model.

### Searching the knowledge base

The model can now choose the read-only `search_knowledge` tool to search the
`knowledge` table by tutorial title, number or keyword; results include the
document title, its stored text and its source. When the user opens a tutorial
from the knowledge base, the system fetches that document's text by ID instead
of only searching the 50 base care methods with BGE-M3. **View knowledge base
document** under an answer expands the text actually stored in the database;
source links point to the external original material.

The knowledge base includes synthetic discussion exercises, which may be only
discussion prompts rather than full research text or clinical procedures. For
example, Tutorial 064 is a discussion exercise from family-communication
training; the original paper does not prove a specific step just because this
exercise exists. Finding a document by title or number does not mean it was
clinically reviewed, nor that the database holds the paper's full text.
General care questions can still use local BGE-M3 care-method retrieval.

Documents returned by the database tool are given to the model as reference.
To control context, one request has a total text budget of about 12,000
characters, shared across several results. Documents over the budget are
marked as truncated, and the page can still expand the full stored text. Read
the original papers through the source links; having a link does not give the
model the paper's full text.

---

## 中文

### 当前网站的统一助手

任意页面点击「助手」打开同一个聊天面板。选择护理对象后，可提问近况、整理护理记录或排班。开启聊天面板中的外部 AI 后，模型可以把自然语言观察整理成可编辑表格。核对日期、用药、异常事件及其他字段后确认保存，再到「患者近况」或「每日护理日志」查看。

- **机构推荐**：试问「找吉隆坡每月 RM 2,000 以内、至少 4 星的日托」。结果列出匹配依据和可尝试放宽的条件，打开地图时沿用筛选。
- **排班与交接**：试问「我周三下午没空，帮我找人接班并整理交接」。核对并确认没空表后，助手会尝试生成班表草稿和近期交接摘要。也可在排班页手动提交时间。发布或修改班表由圈主确认。
- **记忆**：「助手记忆」可查看或清理最近三轮的线程上下文（7 天）、按护理圈保存的中期摘要（30 天），或经确认保存的长期偏好。清除记忆不影响护理日志或班表。

下面的说明保留了早期演示版知识问答和工具的接口背景。当前网站以这个统一助手入口为准。

### 启动与使用

1. 启动 PostgreSQL，双击项目根目录的 `start_windows.bat`。若页面已在运行，停止原来的 CareBridge 服务后重新启动；浏览器访问 `http://127.0.0.1:8000/` 并刷新页面。
2. 登录自己的账号；可使用页面上的 Caregiver demo 演示账号。左侧选择“护理助手”。
3. 在“知识助手”中直接输入问题。登录账号只有一个护理圈时，涉及护理的问题会自动关联该圈；多个护理对象时请说明姓名或护理圈名称。
4. 模型根据对话选择回答、搜索教程或使用护理工具。单独的“护理助手”页面也提供手动选择工具和机构筛选的界面。
5. 推荐条目可收藏和标记“有帮助／不合适”。反馈只对本人保存，并用于轻微调整符合搜索条件的后续结果顺序。任务需点击“确认添加任务”，同一草稿重复确认不会创建重复任务。
6. 从机构搜索结果点击“整理预约问题”，可以查看联系方式和准备问题；不会自动联系或预约机构。

护理日志请在“每日护理日志”填写。中文、英文和马来语界面可在右上角切换；关键词识别支持部分中英马来语表达。教程原文和记录按其原始语言显示，当前工具结果不是完整的三语实时翻译。在“知识助手”中，启用外部 AI 后，模型会结合当前问题与近期上下文自行判断是否检索护理资料；可以直接要求切换回答语言。界面语言作为默认值，最近的明确语言要求优先。登录后会继续保存原有长期摘要。关闭外部 AI 时则回退到本地关键词规则，无法由模型理解意图。

### 工作方式与限制

- 这是演示版 Agent：知识助手使用模型结合上下文选择受限工具，每轮最多自动执行一个工具；单独的护理助手页面也支持规则路由与手动选择。语义检索须在 `.env` 开启 `EMBEDDING_SEARCH=true`，并按 `EMBEDDING.md` 准备 BGE-M3 模型及向量。护理圈记录默认留在本地；用户明确指定日期要求翻译时，所选记录的显示字段会发送给配置的 AI。使用外部模型时，请注意页面提示的数据发送范围。
- 选择护理圈时，服务端检查当前用户是否是成员。最近最多 3 条记录参与需求关键词和教程检索；记录查看最多 5 条，对比最多使用最近 30 条。摘要是摘录近期内容，不是模型生成或临床摘要。对比显示两段各 7 天内记录中出现关键词的记录数，不等同发作次数或医学趋势。
- 机构按现有数据中的城市、类型及护理阶段筛选；自动建议的服务类型由关键词匹配产生，不代表诊断或医疗适配。项目里的演示机构是虚构的，不可作为真实转介；真实机构需要录入并独立核验。
- 教程数据和来源尚未经过专业审核，不可当作诊断、处方或个体化治疗依据。原始来源链接取决于现有教程数据。
- 收藏、反馈、任务草稿存储在当前数据库；启动服务时会自动创建新增的数据表。分享项目时 `.env`、密钥、真实护理记录和本地数据库不应放入 Git。其他人需要自己的 PostgreSQL 配置和向量导入，详情见 `POSTGRESQL.md`、`EMBEDDING.md`。
- 关键接口测试：在项目根目录执行 `.venv\Scripts\python.exe -m pytest backend/tests/test_api.py -q`。测试使用独立的临时 SQLite 数据库，不会写入当前 PostgreSQL。

### 知识助手：自动关联护理资料

知识助手不需要选择虚构患者、护理圈或 AI 模式。登录后，如果账号只有一个护理圈，涉及护理的问题会自动使用该圈的护理阶段和最多三条近期记录做本地教程检索；已有的一般聊天记录和长期摘要继续使用。若账号关联多个护理圈，请在护理问题中写明护理对象姓名或护理圈名称，系统只检索唯一匹配的对象；无法确定时会先询问，不会混合记录。为避免不同对象的对话混用，多对象账号在此路径下不会使用通用近期聊天作为个人护理上下文，具名对象可使用其独立长期摘要。未登录或没有护理圈时使用一般资料。

用户账号保存姓名、邮箱和角色；护理对象资料包括姓名、护理阶段，以及可选的年龄、背景和护理需求。更完整的诊断史档案尚未建立。护理记录中的饮食、行为、活动、体征和备注可用于本地检索，护理记录默认不会直接发送给外部模型；明确要求翻译指定日期的记录时，该条记录的显示字段会发送给外部模型；用户输入的问题、聊天、摘要和检索到的教程片段可能发送给已配置的 AI 服务商。

### 知识助手的多轮决策与工具（更新）

知识助手向配置的模型发送当前消息、最多六条近期聊天和已保存摘要（如可用）；模型结合上下文选择直接对话、翻译上一条回答、检索护理教程，或调用护理工具。语言切换没有固定关键词分流；模型决定如何处理，翻译时也会收到近期对话、当前要求和摘要。翻译后的界面沿用上一条回答的来源，标明来源未重新检索；若模型输出因长度截断，接口会返回错误而不是显示残缺翻译。

当前可自动调用的本地工具包括护理记录、护理记录摘要、两周记录提及数对比、需求关键词识别、医疗机构筛选及任务草稿；护理问题使用本地 BGE-M3 教程检索。机构结果可继续整理预约问题或收藏和反馈。记录草稿和任务草稿都必须经用户确认才写入正式记录。每一轮目前最多自动执行一个工具，不是无限循环规划；界面可通过后续提问继续操作。模型可能误选工具或解释不完整，需查看实际结果。

模型会收到用户写入的消息和已有对话摘要。为了保护数据，数据库中读取的患者背景和护理记录默认只在本地用于工具或检索，不会自动作为工具结果发给模型；用户明确要求翻译具体日期的记录时，该条记录的显示字段会发送给已配置的外部 AI；记录工具把结果直接展示给已授权的家属。因而模型不能声称直接读过完整病历，也不能基于未发给它的数据库字段进行自由推断。多护理对象账号为避免混用，个人护理工具在无法确定对象时会要求写明姓名。

护理工具结果在多轮对话中独立保存。继续要求“说中文”或“把刚才的结果再显示一次”时，助手会保留原来的可读工具结果并再次检查护理圈权限；字段和已识别的关键词可随回答语言显示，但数据库记录正文仍保留原语言，不自动发送给外部模型翻译。已显示过的聊天摘要与记录正文是不同内容，不能把只翻译提示语当作翻译了记录。涉及任务等可写操作的草稿不会作为只读结果重复携带。

当用户明确请求“把 YYYY-MM-DD 的护理记录翻译成中文／英文／马来语”，模型可选择记录翻译工具。服务端仅查找当前用户所属护理圈中指定日期的一条记录，发送该记录在助手中显示的非空字段给配置的外部 AI，并把译文与可展开的原文一起展示，不修改原记录。查询不到、日期有多条（可在问题中写 #记录编号）、无授权或翻译无效时不会输出猜测结果。一般的“说中文”依旧只改变回答语言或重放本地记录，不会发送数据库记录用于翻译。

当上一条结果是护理记录时，家属可以追问“饮食呢”“情绪呢”等；模型根据对话选择记录工具和相应字段，页面只展示最近五条记录中已填写的相关内容；如果没有填写会明确说明。原始记录仍在本地处理，不会因此发送给模型。询问“饮食应该怎样照顾”等护理方法时，模型可改用教程检索。

如外部 AI 已拿到教程但连续返回空内容或不完整内容，网站会明确提示 AI 未能完整回答，并保留已检索的来源摘录；不能把摘录当成模型生成的个性化建议。首次启用本地 BGE-M3 可能需要额外加载时间。

### 清空聊天与追问

在知识助手顶部选择“清空聊天”，再次确认后会清除当前浏览器会话中的聊天消息，并删除该会话的追问计数。根据原有需求，已保存的长期摘要和护理记录不会被清除；登录后新的对话仍可能使用该摘要。其他浏览器或其他账号的聊天不会因此清除。

当模型认为缺少回答所必需的信息时，可以每次提出一个追问。同一会话、同一问题最多提出三次追问；如果第三次追问后的补充仍不足，系统会说明目前无法可靠回答。模型认为可以回答、或识别到用户明确转到新问题时，当前追问计数会重置。紧急提示优先。信息是否充分和问题是否改变仍由模型判断，可能出现误判；上限由服务端计数，不依赖模型自行遵守。

### 知识库数据库搜索

模型现在可选择只读 `search_knowledge` 工具，按教程标题、编号或关键词查询知识库的 `knowledge` 数据表；搜索结果中有文档标题、数据库正文和来源。用户点选知识库中的教程时，系统直接按该文档 ID 取回正文，不再仅用 BGE-M3 搜索 50 条基础护理方法。助手回答下方的“查看知识库文档内容”可展开数据库中实际提供的文本；来源链接指向外部原始资料。

知识库含有合成的讨论练习，内容可能只是讨论提示，并非完整的科研原文或临床操作流程。例如 Tutorial 064 是一条家庭沟通培训的讨论练习；原论文并不因为这条练习而证明某个具体步骤。按标题或编号查到文档不代表文档经过临床审核，也不意味着数据库全文覆盖了原论文。普通护理问题仍可使用本地 BGE-M3 护理方法检索。

数据库工具返回的文档会提供给模型作为参考；为控制上下文，单次总正文预算约 12,000 字符，多篇结果分配该预算。超过预算的文档会被标明截断，页面仍可展开查看数据库里的完整正文。原论文仍需通过来源链接阅读，模型不会因有链接而自动获得论文全文。
