# Logs, Metrics, Traces and RAG Evaluation / Logs、Metrics、Traces 和 RAG 测试

[English](#english) · [中文](#中文)

## English

### Observability

- **Logs:** `carebridge.observability` writes a JSON event when each request
  completes, with the trace_id, method, matched route template, status code
  and duration. It does not log question text, query parameters, care logs,
  patient IDs, authentication tokens or model prompts. Uvicorn's default
  access log is turned off so URL query strings are not printed. When run in
  the background, output goes to
  `../.local/carebridge.observability.stderr.log`; when run from a terminal,
  logs appear in the terminal. Logs from other third-party components still
  need their own review.
- **Traces:** built with the OpenTelemetry SDK. Every request creates an
  `http.request` span; vector retrieval creates a child span `rag.retrieve`,
  and calls to the external LLM create `rag.generate`. Each response's
  `X-Trace-ID` header matches the trace_id in the JSON logs. Traces are only
  written as local JSON: there is no Jaeger/OTLP exporter, cross-service
  propagation or persistent tracing platform yet.
- **Metrics:** after an administrator signs in, `GET /api/admin/metrics`
  (`Authorization: Bearer <admin token>`) returns Prometheus-format metrics:
  request counts, status classes and latency, plus counts and durations of
  retrieval and generation. Anonymous users and non-administrators are
  refused. Metrics live in memory, reset on restart and are not merged across
  processes, so this is not long-term monitoring.

### Dataset evaluation

`data/evaluation/retrieval_cases.jsonl` contains 30 fictional questions in
English, Chinese and Malay (10 per language), covering communication, repeated
questions, agitation, bathing, wandering, home safety, eating, sleep,
toileting and hospital support. The labels were made by the project team and
have not been reviewed by clinical experts.

`reports/retrieval_evaluation.json` stores, for each question, the expected
category, the top five methods with their similarity, whether the category was
hit, and a summary. The metrics are category-level Hit@1, Hit@3 and MRR@5.
They do not measure whether a care method is correct or safe, and they do not
test LLM answer quality, real patients, personalised Care Circles or emergency
routing.

Run:

```powershell
# Start PostgreSQL first, with the model vectors imported and the embedding dependencies installed
.venv/Scripts/python.exe scripts/evaluate_retrieval.py
.venv/Scripts/python.exe -m pytest -q backend/tests
```

The evaluation script reads the vectors from PostgreSQL, uses the local model,
and overwrites `reports/retrieval_evaluation.json`. The first run may need to
download the model. The dataset is small and its labels are synthetic, so the
results are a development baseline only. A research claim would need a
separate test set labelled by professionals, covering hard, off-topic,
emergency and multilingual questions.

### Incomplete answers from the external model

When the external model returns empty or unfinished output, the service logs a
`llm.provider.incomplete` metadata event with the finish reason, completion
token count, whether reasoning content was present, and the retry count. It
does not log the user's question, care logs, the model's answer or its
reasoning. When the output limit is reached, it retries once or twice with a
larger budget; content filtering is not treated as a failure to retry around.

---

## 中文

### 可观测性

- **Logs**：`carebridge.observability` 输出 JSON 格式请求完成事件。包含 trace_id、请求方法、匹配的路由模板、状态码和耗时；不主动记录问题正文、查询参数、护理日志、患者 ID、认证 token 或模型提示词。默认 Uvicorn 访问日志已关闭，避免输出 URL 查询字符串。现有后台运行的输出文件为 `../.local/carebridge.observability.stderr.log`；从终端运行时日志输出到终端。其他第三方组件的日志仍需单独审计。
- **Traces**：使用 OpenTelemetry SDK。每个请求生成 `http.request` span，向量检索产生其子 span `rag.retrieve`，调用外部 LLM 时产生 `rag.generate`。每个响应的 `X-Trace-ID` 与 JSON 日志中的 trace_id 一致。当前仅输出本地 JSON，没有配置 Jaeger/OTLP、跨服务传播或持久化链路平台。
- **Metrics**：管理员登录后访问 `GET /api/admin/metrics`（Authorization: Bearer 管理员 token），返回 Prometheus 格式。指标包含请求数量、状态类别、请求耗时，以及检索/生成操作次数和耗时。未登录或非管理员不可访问。指标存储在进程内，重启清零；多进程不会自动合并，不是长期监控系统。

### 数据集测试

`data/evaluation/retrieval_cases.jsonl` 包含 30 条英文、中文、马来语的虚构问题（每种语言各 10 条），覆盖沟通、重复提问、焦躁、洗澡、走失、居家安全、饮食、睡眠、如厕和住院支持。标签由项目制作，未由临床专家审查。

`reports/retrieval_evaluation.json` 保存每条问题的期望类别、前五个方法及相似度、分类命中和汇总。指标是类别级 Hit@1、Hit@3 和 MRR@5，不是护理方法正确率、推荐安全率，也未测试 LLM 生成质量、真实患者、个性化护理圈或紧急分流。

运行：

```powershell
# 先启动 PostgreSQL，确保已导入模型向量和安装 embedding 依赖
.venv/Scripts/python.exe scripts/evaluate_retrieval.py
.venv/Scripts/python.exe -m pytest -q backend/tests
```

评测脚本仅读取 PostgreSQL 中的向量，会使用本机模型，输出文件 `reports/retrieval_evaluation.json` 会被覆盖。首次使用模型可能需要下载。当前数据小、标签合成，结果只用于开发基线；要用于研究结论需另建由专业人员标注、相互独立的测试集，评估困难问题、无关问题、紧急情况和多语言表现。


### 外部模型不完整回答

当外部模型返回空内容或输出未完成，服务会记一条 `llm.provider.incomplete` 元数据，包含结束原因、完成 token 数、是否有思考内容和重试次数，不记录用户问题、护理记录、模型正文或思考正文。达到输出上限时会有限度地扩大预算重试；内容过滤不会被当作可绕过的重试失败。
