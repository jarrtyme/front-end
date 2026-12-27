## 项目通用规则

若当前会话尚未加载项目根目录的 AGENTS.md，开始任务前先读取 ../AGENTS.md 并遵守其中的设计、开发和节省上下文规则。

## 前端入口

- 路由在 `src/router/`。管理台布局为 `src/views/LayOut/layout.vue`，路由元数据与菜单权限共同决定可见入口。新增按钮使用原生 button 或 Element Plus 控件，并提供焦点、加载和失败反馈。
- `pages/studio/` 下 Workspace、SiteManager、Editor、Content 分别负责工作区、站点设置、页面搭建与文章编辑。组件编辑使用 BlockInput，预览使用 BlockPreview，访客页与画布通过 DynamicComponentRenderer 和 normalizeBlock 共用转换逻辑。
- 全局样式入口为 `src/styles/index.scss`。通用表单和弹窗优先使用共享组件。局部样式限制在对应组件内，检查插槽、弹窗挂载到 body 后的样式以及窄屏触控。
- 图片轮播与滚动吸附共用 CarouselArrows，使用原生按钮并检查首尾禁用状态、键盘焦点和拖动交互。
- API 封装在 `src/api/`，使用 `src/utils/request.js` 发出 POST。全量选择器通过 `loadLibrary` 按页读取，核对不同接口的 `list/totalPages` 和 `users/pages`。普通表格由服务端筛选和分页。
- 编辑器改动检查新增、撤销、调序、离开提示、草稿回读、预览与发布。保留版本冲突提示和旧数据兼容逻辑。
