# 模拟护理支持数据（用于 RAG 开发）

本目录使用 UTF-8 JSON Lines 保存模拟数据，每行是一个独立 JSON 对象。护理教程和患者文件用作 RAG 开发与演示，不会全部自动导入数据库。机构目录直接读取本目录的机构文件。

- `tutorials.jsonl`：500 条护理情境记录。`symptom_tags`、`suitable_when` 描述可用于检索的症状或护理困难；`care_steps` 是可尝试的做法；`seek_help` 提供何时寻求帮助；`source_id` 和 `source_url` 可回溯直接使用的护理指南；`related_research_ids` 指向相关背景研究，并不表示论文逐一验证该方法。
- `patients.jsonl`：50 个虚构患者资料，增加了模拟的 `observed_symptoms` 和 `symptom_categories`，可用于测试症状匹配。这些不是诊断或真实病历。
- `facilities.jsonl`：50 条虚构机构记录，覆盖马来西亚 10 个城市和五类照护服务。包含模拟地图坐标、月度费用估算（MYR）、评分及三条演示评论、照护语言、名额、接送和轮椅通行信息。机构地图和聊天查询共用这一文件，可直接读取，无需导入数据库。坐标、报价和评论均为演示值。
- `sources.jsonl`：12 个护理指南来源和 8 篇研究论文来源。原文保留为 `url` 指向的在线全文页面，不包含在本地文件中。
- `generate_care_dataset.py`：重新生成上面三个当前数据文件；运行前请备份手工修改。脚本读取以 `_legacy` 结尾的资料。
- `*_legacy.jsonl` 和 `generate.py`：上一版学习练习数据和生成脚本，保留供对照。旧脚本只写入旧版文件。

## 数量与使用边界

500 条由 **50 个不同护理方法 × 10 个虚构情境**构成，并不代表 500 个独立方法或 500 篇论文。每个情境带有相同的 `method_id`；检索时建议按 `method_id` 去重，避免相似结果挤占推荐位置。情境用于测试，方法是对对应公开指南的简短转述，未经过临床审核。原文需要联网阅读；有关转载需自行核查来源许可。

数据仅用于开发与演示，不应直接作为临床决策或真实患者的个性化建议。症状可能有不同原因，尤其是突然发生或快速恶化的变化，需要专业人员评估。建议正式使用前由专业人员审查条目、来源适用性及本地服务信息。

## JSONL 读取示例

```python
import json
from pathlib import Path
root = Path('data/mock')
with (root / 'tutorials.jsonl').open(encoding='utf-8') as f:
    tutorials = [json.loads(line) for line in f if line.strip()]
with (root / 'patients.jsonl').open(encoding='utf-8') as f:
    patients = [json.loads(line) for line in f if line.strip()]
print(len(tutorials), len(patients))
```

推荐分别处理护理指南和患者资料，保留 `source_id`、`source_url`、`method_id`、`symptom_tags`、`seek_help` 与审核状态，优先过滤适用条件，再对方法去重后排序。真实患者资料必须单独设计授权、同意和隔离，不应进入公共知识索引。

更新：当前项目也提供了 BGE-M3 向量文件及 PostgreSQL 导入工具。详细步骤请看项目根目录的 `EMBEDDING.md`；本目录仍是原始数据。
