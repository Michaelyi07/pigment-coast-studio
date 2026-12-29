# 来源、制作记录与使用范围

本题按真实项目流程独立设计与制作，场景、项目名、文件名、颜色与示例操作均为合成内容。使用 Codex 辅助编写题面、设计图元、程序与测试，Chromium 执行网页和截图，Python 对照输入并整理证据。没有引用客户生产数据、真人资料、第三方产品截图、委托经历或专业人员背书。

|文件或素材|来源与制作方式|范围|
|---|---|---|
|brief.md、inputs/components.md、inputs/anchors.csv、rubric.md 及说明文档|围绕印前工作设计操作、异常、屏幕坐标与判据|自制|
|inputs/cala.png、reference/cala.png|自绘海岸，多边形山脊、建筑、帆船、手工定义的色阶与种子颗粒，经 Python 和 Pillow 栅格化。两处为同一文件。|自制|
|inputs/1280.svg、1366.svg、1440.svg|按独立视口绘制静态矢量母稿。自行定义图元、字位、窗口、刻度及边界，嵌入同一底图，先于网页实现。|自制|
|inputs/strokes.json、tokens.json、reference/symbols.js|独立绘制的路径数据与调色值，运行副本转换为脚本常量|自制|
|reference 下其余文件、checks、preview.html|本题完整网页源码、静态服务、测量程序、判定程序和内嵌预览。无第三方库代码打包。|自制|
|evidence|自制页面在 Chromium 的截图、导出、测量和判定，Pillow 计算差异及叠图|自制输出|

就交付方有权授权的全部自制内容，包括题面、母稿、素材、代码、参考成品、标注、实测记录和派生图，允许客户复制、使用，进行 AI 模型训练、评测、改写加工、内部分析及改编造题。工具本身和系统字体不随包分发，遵循各自许可。

## 工具与依赖
- 运行只用 [Node.js 22.23.1](https://github.com/nodejs/node/blob/v22.23.1/LICENSE) 内置模块（MIT 与随附第三方许可）及本地 [Chromium](https://chromium.googlesource.com/chromium/src/+/main/LICENSE) 161.0.8219.4（BSD 风格及各组件许可）。浏览器调用系统自带 Arial 或无衬线回退，未包含字库。无需联网获取资源。
- 制图和检测用 [Python 3.13.3](https://docs.python.org/3/license.html)（PSF）、[Pillow 12.3.0](https://github.com/python-pillow/Pillow/blob/main/LICENSE)（HPND）、[Playwright Python 1.59.0](https://github.com/microsoft/playwright-python/blob/main/LICENSE)（Apache-2.0）。这些仅为制作或检测环境，运行参考作品不要求安装。
- [Codex](https://openai.com/codex/) 作为制作工具参与设计和编码，独立上下文复核，不附工具程序或服务凭证。以上链接只用于许可与来源查阅。
