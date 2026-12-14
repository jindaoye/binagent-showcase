# BinAgent · 灵感画室

BinAgent 是一个三人协作开发的图像创作 Web 应用，支持文字生图、参考图编辑和多轮修改。用户可以从任意历史成图继续创作，系统会沿用该版本的需求，并在信息不足时追问。

这是项目的脱敏源码展示版，包含 React 前端、FastAPI 后端、数据库迁移和 H3 推理适配。模型权重、运行凭据和生产数据需要在自己的环境中准备。

## 系统设计

```mermaid
flowchart LR
    A["React 创作工作台"] --> B["FastAPI 消息接口"]
    B --> C["DeepSeek 意图与需求分析"]
    C -->|"咨询或缺少信息"| D["文字回复或追问"]
    C -->|"可执行"| E["PostgreSQL 任务队列"]
    E --> F["独立 GPU Worker"]
    F --> G["提示词增强与 H3 推理"]
    G --> H["校验并保存图片结果"]
    H --> A
```

- **前端**用 React、TypeScript 和 Vite 实现会话、参考图编辑、生成参数选择和排队状态轮询。历史列表只请求缩略图，查看或下载时才取原图。
- **后端**用 FastAPI、SQLAlchemy 和 Alembic 管理账号、会话、附件与生成任务。登录使用 Cookie 会话，图片读取校验归属，提交以客户端消息 ID 去重。
- **Agent**用 DeepSeek 区分新建、编辑与咨询，判断是否追问，并提出原子需求的增删改。代码校验修改依据和需求 ID，再把有效需求按任务保存。编辑旧图时继承其需求快照。
- **推理**由独立 Worker 调用 MiniMax H3 CLI，Web 进程不加载模型。支持 BF16 与 NVFP4、五种宽高比和 1K / 2K / 4K 输出。可以启用内容审核与 TrustMark 隐形水印。

## 项目评估

| 项目 | 对照结果 | 测量范围 |
| --- | --- | --- |
| 文生图提示词增强 | 首图全要求通过率 **75% → 85%** | OneIG-Bench-ZH 20 题，比较官方 PE 与官方 PE + 冻结原子需求标注 |
| 参考图编辑增强 | VIEScore 综合分 **5.92 → 7.98** | GEdit-Bench 中文单参考图 20 组配对，对比原指令与官方编辑模板 + DeepSeek |
| 队列查询优化 | 排位查询 P95 **1.70 秒 → 210 毫秒** | PostgreSQL 隔离压测，约 10 万条合成任务，8 路并发 |

图像质量数据来自项目离线对照实验。队列指标衡量排位查询路径。

## 本地运行

需要 Python 3.12 或 3.13，以及 Node.js 24。默认使用 SQLite 和本地验证码 outbox，适合查看 Web 流程，无需 GPU。

在 `backend` 中启动 API（PowerShell）：

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -e '.[dev]'
Copy-Item .env.example .env
.\.venv\Scripts\python.exe -m alembic upgrade head
.\.venv\Scripts\python.exe -m uvicorn app.main:create_app --factory --host 127.0.0.1 --port 8000
```

在另一个终端进入 `frontend`：

```powershell
npm ci
npm run dev
```

打开 [本地创作工作台](http://127.0.0.1:5173)。注册验证码保存在 `backend/.local/outbox/`。配置真实生成请见 [H3 推理接入](docs/generation-integration.md)，接口见 [API 说明](docs/api.md)。

MiniMax 官方编辑模板由使用者从 [官方模型仓库](https://huggingface.co/MiniMaxAI/MiniMax-H3-Image-PE) 获取，安装位置见推理接入文档。
