# CareBridge Feature Overview / 功能清单

[English](#english) · [中文](#中文)

## English

CareBridge is a digital support platform for families and caregivers of people living with dementia. It supports care documentation, resource discovery, knowledge-based questions, and team coordination.

| Module | Implemented features |
|---|---|
| Accounts and access control | Supports registration, sign-in, and sign-out, with caregiver and administrator roles. Access to patient status and schedules is based on Care Circle membership. |
| Dashboard and Care Circles | Displays a summary of resources, guides, and tasks. Families can create circles, add registered members, record the care stage, and create shared tasks with due dates. |
| Daily care logs | Caregivers can create and edit medication, incident, meal, mood, behaviour, activity, vital sign, and note entries. When external AI is enabled, the assistant turns a plain-language observation into an editable table for review and confirmation before saving. |
| Patient status | Retrieves recent status, medication, and incident records for the selected care recipient and date range. Answers are written in plain language, with expandable original entries. External AI can translate relevant records on request. |
| Resource directory and Care Navigator | Users can search by keyword, location, service type, and care stage. The navigator suggests up to 3 care guides and 3 verified services for the care stage and support need, and says why each one was suggested (fixed rules in `backend/navigator.py`, checked by 10 test scenarios). |
| Selangor service directory | Lists 11 real dementia-related services in Selangor, each with its public source page. For the prototype, 6 arrive already verified, so caregivers, the map and the Care Navigator show them at once (the admin console marks them "Verified in the prototype data"). The other 5 wait until an administrator verifies each against its source. Details a provider does not publish, such as fees or the dementia stages it accepts, are left blank. Map points © OpenStreetMap contributors (ODbL). |
| Chat service search | When asked to find a service ("day care in PJ", "memory clinic near Sunway"), the chat lists the matching verified listings first, each with its source. Only when none matches does it fall back to 50 invented facilities that demonstrate filtering by budget, rating, care language, availability, wheelchair access, and transport. Their fees, ratings, and reviews are made up, so the answer says no verified service matched and labels every sample item "Sample data, not real". |
| Knowledge base and RAG question answering | Users can browse guides or search by title, reference number, or topic. The assistant retrieves relevant material to answer questions and shows sources and original links when available. |
| Unified care assistant | One shared, collapsed-by-default chat panel serves the entire website. It uses page, care recipient, and conversation context to choose tools for status, logs, facilities, scheduling, or knowledge retrieval. |
| Three memory layers | Thread memory retains up to three recent exchanges for up to seven days. Medium-term summaries are kept by account and Care Circle for 30 days. Users can confirm, view, edit, or delete long-term preferences. |
| Care scheduling and handover | Caregivers can fill an Excel-style unavailability grid or describe a period in chat and review it before confirming. The planner uses confirmed availability and highlights gaps and conflicts. Circle owners can edit and publish rosters or replan only affected dates. Handover summaries use recent care logs. |
| Administration | Administrators can view statistics, add care resources and guides, and update the verification status of non-demo resources. |
| Multilingual and mobile interface | The website and assistant support Chinese, English, and Malay. The schedule grid keeps date and time headings visible and can scroll horizontally on phones. |

The repository includes fictional patients, simulated care histories, tutorial scenarios, and evaluation data. Facility listings, prices, and reviews are simulated for academic demonstration.

---

## 中文

CareBridge 是面向失智症患者家属与照护者的数字支持平台，提供护理记录、资源查找、知识问答和团队协作。

| 模块 | 已实现功能 |
|---|---|
| 账户与权限 | 注册、登录和退出，区分照护者与管理员。患者近况和排班查询按护理圈成员身份授权。 |
| 首页与护理圈 | 首页展示资源、指南和任务概况。家属可创建护理圈、添加已注册成员、记录护理阶段，并创建带截止日期的共享任务。 |
| 每日护理日志 | 可手动新增和编辑用药、异常事件、饮食、情绪、行为、活动、体征及备注。开启外部 AI 后，可把自然语言观察整理成可编辑表格，确认后保存。 |
| 患者近况 | 按所选护理对象和日期查询近况、用药和异常事件，显示自然语言回答及可展开的原始日志。开启外部 AI 后可按需翻译。 |
| 资源目录与阶段导航 | 按关键词、地区、服务类型和护理阶段查找资源。护理导航根据护理阶段和支持需求推荐相关资源及指南。 |
| 雪兰莪服务目录 | 收录 11 项雪兰莪真实失智症相关服务（ADFM 中心、记忆与老年专科门诊、日间、喘息、住宿及居家照护），每项都附公开来源网页。原型阶段其中 6 项导入时已核实，照护者、地图和护理导航可直接看到（管理后台标注为“已在原型数据中核实”）；其余 5 项以“等待核实”导入，管理员对照来源核实后才会显示。机构未公布的信息（如费用、接收的失智阶段）留空。地图坐标 © OpenStreetMap 贡献者（ODbL）。 |
| 聊天查找服务 | 在聊天中查找服务时（如“八打灵再也的日间护理”“Sunway 附近的记忆门诊”），先列出符合条件的已核实服务及其来源。只有在没有匹配的已核实服务时，才改用 50 家虚构机构演示按预算、评分、照护语言、名额、轮椅通行和接送筛选。它们的费用、评分和评论均为虚构，因此回答会先说明没有匹配的已核实服务，并在每个示例条目上标明“示例数据，并非真实”。 |
| 知识库与 RAG 问答 | 可浏览指南并按标题、编号或主题查找。助手可检索相关资料并根据资料回答，显示可用的来源和原文链接。 |
| 统一护理助手 | 全站共用一个默认收起的聊天框，根据当前页面、护理对象和对话上下文选择近况、日志、机构、排班或知识检索工具。 |
| 三层记忆 | 线程记忆保留最近三轮可用上下文，最长 7 天。中期摘要按账户和护理圈保留 30 天。用户可确认保存、查看、修改或删除长期偏好。 |
| 照护排班与交接 | 照护者可在 Excel 式网格中填写没空时段，或口述后编辑草稿再确认。按已确认的时间生成班表并标明空缺和冲突。圈主可编辑发布班表，也可只重排受影响的日期。交接摘要依据近期日志生成。 |
| 管理后台 | 管理员可查看统计、新增护理资源和知识指南，并更新非模拟资源的核验状态。 |
| 多语言与移动端 | 网站和助手支持中文、英文和马来语。排班网格固定日期和时间表头，支持手机横向滚动。 |

项目随附虚构患者、模拟护理历史、教程情境和评测数据。机构、价格及评论均为学术演示用的模拟内容。
