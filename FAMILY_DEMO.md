# Family Demo: Patient Profiles, Care Logs and Chat Drafts / 家属演示：患者资料、护理记录与聊天草稿

[English](#english) · [中文](#中文)

## English

The project includes three **entirely fictional** patients. Each has its own
family account, Care Circle, patient profile and three initial simulated
history observations. The data exists only to demonstrate the family workflow.

| Scenario | Family login email | Initial password | Care recipient |
| --- | --- | --- | --- |
| Night-time sleep | `family.sleep@demo.local` | `Demo12345!` | Fictional person 36, age 67, fictional severe stage |
| Bathing care | `family.bathing@demo.local` | `Demo12345!` | Hani (fictional), age 68, fictional mild stage |
| Repeated questions | `family.repetition@demo.local` | `Demo12345!` | Mei (fictional), age 76, fictional moderate stage |

These are public accounts and passwords for demonstration only. Do not use
them in production or with real patient data.

### Steps

1. Start the website and sign out. In the sign-in dialog, click the matching
   family demo button, or enter the email and password from the table.
2. Open **Daily Care Log** to see the patient profile and history. Click
   **Edit entry** on any entry, change it and click **Save changes**. Members
   of the same Care Circle can view and edit its entries; other family
   accounts and administrators outside the circle cannot change them through
   these APIs.
3. Open the **Knowledge Assistant** and click **Try a family care question**,
   or type a question such as "He often wakes at night, how should I care for
   him?" The assistant links the account's only Care Circle automatically and
   uses the patient's background, care needs, stage and recent logs for local
   retrieval.
4. Write a clear request in the chat, such as "Please record: woke twice last
   night". The assistant recognises it as a logging request and shows a draft.
   You can also click **Turn this message into a care log** under any message
   you sent. The draft keeps your original words; the model does not invent a
   diagnosis. Check and correct the observation date and content, then click
   **Confirm and save**. The date defaults to today on the server, so change
   phrases like "yesterday" to the actual date by hand.
5. Go back to **Daily Care Log** to view and edit the new entry. Confirming the
   same draft again does not create a duplicate. Drafts expire after 30 minutes
   and can be generated again.

If the model does not recognise a sentence as a logging request, use the draft
button under the message. If the account belongs to several Care Circles, name
the care recipient in the logging request; the button under a message works
only when the account has exactly one Care Circle.

### Rebuilding the demo data on another computer

With PostgreSQL configured and running, dependencies installed and `.env` set
up, run from the project root:

```powershell
.\.venv\Scripts\python.exe scripts\seed_family_demos.py
```

The script reads the fictional patients and timelines in `data/evaluation` and
imports each account once. Running it again does not overwrite imported
entries or a family's edits. If an account with the same email already exists
without the demo import marker, the script skips it instead of taking it over.

### Recent status for the demo patients

Run the command below from the project root. It adds three observations (today
and the two previous days) to each Care Circle that the script manages, with
English, Chinese and Malay content and fictional `MockMed-*` medication labels.
Running it again keeps existing entries and edits and does not add the samples
twice.

```powershell
.\.venv\Scripts\python.exe scripts\seed_family_demos.py --recent-status
```

Sign in with any family demo account and open **Patient Status**. Try "What
medication was recorded recently?" or "Summarise incidents from the last three
days in English." When the page's AI summary and translation is on, the dates
matching the query and the selected log fields are sent to the configured
model. When it is off, the assistant arranges the existing entries in the
answer language and keeps the observation fields in their original wording.

Text typed in the chat, recent conversation, chat summaries and retrieved
tutorial passages may also be sent to the configured external AI. When the
Knowledge Assistant is explicitly asked to translate the care log for a
specific date, that entry's displayed fields are sent to the configured model.
Use fictional data only.

---

## 中文

本项目提供三位**完全虚构**的患者，每位患者各有独立的家属账号、护理圈、患者资料和三条初始模拟历史观察。演示数据仅用于演示家属的操作流程。

| 情景 | 家属登录邮箱 | 初始密码 | 护理对象 |
| --- | --- | --- | --- |
| 夜间睡眠 | `family.sleep@demo.local` | `Demo12345!` | Fictional person 36，67 岁，虚构重度阶段 |
| 洗澡照护 | `family.bathing@demo.local` | `Demo12345!` | Hani (fictional)，68 岁，虚构轻度阶段 |
| 反复提问 | `family.repetition@demo.local` | `Demo12345!` | Mei (fictional)，76 岁，虚构中度阶段 |

这些是仅供本地演示的公开账号和密码，不能用于生产环境或真实患者数据。

### 操作

1. 启动网站并退出当前账号，在登录弹窗点击对应的家属演示按钮，或输入上表中的邮箱和密码。
2. 打开“每日护理日志”，查看患者资料和历史记录；点击每条记录的“编辑记录”，修改后点击“保存修改”。同一护理圈成员可以查看和编辑该圈记录，其他家属账号及不属于该圈的管理员不能通过这些接口修改。
3. 打开“知识助手”，点击“试用家属护理提问”，或输入问题，例如：“他夜里经常醒来，我应该怎样照顾？” 助手会根据账号自动关联唯一的护理圈，在本地检索时参考患者背景、护理需求、阶段及近期记录。
4. 在聊天中明确写“请记录：昨晚醒来两次”，助手可识别为记录请求并显示草稿。也可以点击任意自己发出的消息下方的“将这条消息整理成护理记录”。草稿保留原话，不由模型虚构诊断。请核对、修改观察日期与内容，再点击“确认保存记录”；日期默认是服务器当天，像“昨天”的描述需要手动改成实际观察日期。
5. 回到“每日护理日志”查看和编辑新记录。重复确认同一草稿不会重复创建记录；草稿 30 分钟后失效，届时可重新生成。

如果模型未把某句话识别为记录请求，可以使用消息下方的草稿按钮。账号关联多个护理圈时，需要在明确记录请求中写明唯一的护理对象姓名；消息下方按钮只支持账号恰有一个护理圈的情形。

### 其他电脑重建演示数据

在已配置并启动 PostgreSQL、安装依赖且建立好 `.env` 后，从项目根目录运行：

```powershell
.\.venv\Scripts\python.exe scripts\seed_family_demos.py
```

导入脚本读取 `data/evaluation` 中的虚构患者及时间线，为每个账号导入一次；重复运行不会覆盖已导入的记录或家属的修改。若同名邮箱已存在但没有演示导入标记，脚本跳过该账号，不会接管它。

### 演示患者近况

在项目根目录运行以下命令。它会给每个由导入脚本管理的演示护理圈追加今天和前两天的三条观察，包含英文、中文、马来语内容及 `MockMed-*` 虚构药品标签。再次运行会保留现有记录及修改，也不会重复添加样例。

```powershell
.\.venv\Scripts\python.exe scripts\seed_family_demos.py --recent-status
```

登录任一演示家属账号并打开“患者近况”，尝试问“最近记录了哪些用药？”或“请用英文总结最近三天发生的异常事件”。启用该页的 AI 总结与翻译时，会把查询匹配的日期和所选日志字段发送给配置的模型。关闭时，助手使用回答语言组织已有记录，并保留观察字段的原文。

聊天中输入的文字、近期对话、聊天摘要及检索到的教程片段也可能发送给配置的外部 AI。知识助手明确请求翻译指定日期的护理记录时，该条记录的显示字段会发送给配置的模型。请只使用虚构资料演示。
