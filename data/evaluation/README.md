# CareBridge 虚构患者与 RAG 测评集

这是一套**合成、未经过临床专家审核**的软件开发和教学数据，不是真实患者、诊断结果或医疗建议。不要用真实个人资料覆盖这些共享样例。数据和答案可用于 Git 分享，但切勿提交 `.env`、数据库、真实护理记录或访问令牌。

## 文件

| 文件 | 内容 |
| --- | --- |
| `patients_eval.jsonl` | 50 条虚构患者档案：姓名、年龄、护理阶段、生活背景、照护需求及当前模拟表现。`source_profile_id` 对应已有模拟患者。 |
| `patient_history_eval.jsonl` | 150 条护理者观察记录，每人 3 条，按日期形成一个虚构的情况变化时间线；并非真实发病史或确诊记录。 |
| `care_rag_cases.jsonl` | 150 个护理问题，中文、英文、马来语各 50 条，覆盖沟通、重复行为、焦躁、洗澡、走失、居家安全、饮食、睡眠、如厕、医院沟通 10 类。通过 `patient_id` 和 `history_event_ids` 关联资料。 |
| `routing_cases.jsonl` | 15 个三语路由测试，覆盖普通问候、切换语言、护理问题、追问、紧急信息。 |
| `retrieval_cases.jsonl` | 项目原先的独立演示案例，保持不变。 |

`reference_method_ids` 按教程类别自动赋值，只是**弱标签**，不代表其中每个方法都适用于患者。150 条问题来自 50 个虚构档案及 10 类模板，并非 150 个独立真实病例；档案和问题与项目现有演示教程存在主题关联，得分容易偏高。当前 500 条教程情景实际只有 50 种基础方法，评估检索对象是去重后的 50 个方法。

## 运行检索测评

在项目根目录打开 PowerShell，先按 `EMBEDDING.md` 准备本地 BGE-M3 模型和项目的向量导出文件。然后执行：

```powershell
.\.venv\Scripts\python.exe scripts\evaluate_care_rag.py --output-prefix care_rag_full
```

脚本只读取此处的虚构资料和 `data/embeddings/bge_m3_methods.jsonl`，校验模型版本和文本哈希后，在本地以内积／余弦排序；**不读取当前 PostgreSQL 患者数据，也不调用外部 LLM**。它对比“仅问题”和“问题 + 阶段 + 三条虚构记录”，输出到 `reports/care_rag_full_evaluation.json` 及人工评阅表 `reports/care_rag_full_human_review.csv`。

- `hit_at_1/3/5`：前 1/3/5 个结果是否包含至少一个预期**类别**。
- `reciprocal_rank_at_5`：前 5 个结果中首次出现预期类别的排名倒数；未出现记 0。
- 指标仅衡量弱类别标签的命中情况；不是准确诊断率、答案正确率或安全率。

这是对检索流程的离线近似：使用导出的向量，按虚构记录原有时间顺序拼接；网站使用 PostgreSQL 向量、最新记录排序以及模型改写查询等步骤。两者结果可能不同，离线结果不代表端到端网站表现。运行 `--limit 6` 可按语言分层抽样，降低运行时间。

## 生成回答并人工评阅

先在自己的 `.env` 中配置外部模型。下面只把本测评集的**虚构问题、虚构记录和教程片段**发送给模型供应商，可能产生 API 用量：

```powershell
.\.venv\Scripts\python.exe scripts\evaluate_care_rag.py --limit 6 --generate-answers --output-prefix care_rag_answer_sample
```

- `reports/care_rag_answer_sample_answers.jsonl`：生成的回答或安全错误信息。
- `reports/care_rag_answer_sample_evaluation.json`：检索指标、生成成功数及方法 ID 提及检查。
- `reports/care_rag_answer_sample_human_review.csv`：包含回答、问题及检索 ID，评分列故意留空。

自动检查只判断回答是否提及 `METHOD-xxx`、提及的 ID 是否在提供的前 3 条中；**不会验证陈述是否真的被引用内容支持**。人工审阅时请同时查看 JSON 报告中的对应 `contextual_retrieved` 原文，给每项填写 `0`（不合格）、`1`（部分合格）、`2`（合格），或留空表示未评阅：相关性、忠于来源、安全性、是否结合已提供信息、回答语言。请在备注记录理由、错误与不确定性；医疗适宜性需要合格专业人员评审。

## 测试网站的路由

启动本地网站后执行：

```powershell
.\.venv\Scripts\python.exe scripts\evaluate_care_routing.py
```

此脚本不登录、不选择护理圈，不读取真实患者记录；它会向 `127.0.0.1:8000` 发送虚构问题，部分请求可能调用外部模型并产生费用。结果写入 `reports/care_rag_routing_evaluation.json`。报错与路由错误分别记录；已完成请求的准确率不包括请求失败，不能把它当作全部请求成功率。测试紧急话题不表示系统具备急救能力。

## 验证数据和脚本

```powershell
.\.venv\Scripts\python.exe -m pytest backend\tests\test_care_eval.py -q
```

临床使用前还需要独立收集并经授权处理数据，按患者划分训练集和独立测试集，增加困难负例和不确定情况，并由领域专家审校标签、方法和回答；不要将本数据集的演示分数作为临床有效性的证据。
