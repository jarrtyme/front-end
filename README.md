# Vue 公开站点与管理后台

## 本地启动

先在 [后端仓库](https://github.com/jarrtyme/back-end) 配置 MongoDB 和 JWT_SECRET，启动 Next.js 的 3000 端口。前端使用 Node.js 22，在本仓库执行。

```sh
npm ci
npm run dev
```

打开 [登录页](http://localhost:8080/login) 或 [注册页](http://localhost:8080/register)。普通用户登录后进入 [个人工作台](http://localhost:8080/admin/dashboard)。

## 创建并分享页面

在「我的页面」点击「新建页面」，再点「搭建页面」。添加组件后保存草稿，预览并发布。已发布且启用的页面可匿名访问。

分享地址示例为 `https://wulalaluo.top/jok/YM_ABCDEFGHIJKLMNOPQR`。ID 是数据库主键，YM_ 后接 18 位大写英文字母。改名后链接不变。

| 组件 | 编辑方法 |
| --- | --- |
| 视频 | 选一段视频，填写滚动缩放标题，建议 2～6 个字。预览时向下滚动查看效果。 |
| 滑动卡片 | 选择多项素材，用素材旁的上移按钮调整顺序。 |
| 渐变大标题 | 第一行写标题，其余行写简介。 |
| 参数卡片 | 每行写一项，例如 `24 小时 \| 续航时间`。 |
| 沉浸式封面 | 选一张图片，首行写标题，后面写介绍。 |

公开页面铺满浏览器可用宽度。滑动卡片按组件实际宽度排布，低于 600px 显示一张并露出下一张，600～959px 显示两张，960px 起显示三张。手机预览使用窄屏画布，查看平板横屏效果请打开公开页。

## 常改的文件

| 功能 | 文件 |
| --- | --- |
| 公开页与后台入口 | [路由说明](src/router/README.md) |
| 工作台和编辑器 | [工作台](src/views/LayOut/pages/studio/Workspace.vue) · [编辑器](src/views/LayOut/pages/studio/Editor.vue) |
| 组件名称、素材地址 | [组件配置](src/config/inlineBlocks.js) |
| 预览和公开页渲染 | [渲染入口](src/views/Home/components/DynamicComponentRenderer.vue) |
| 滑动卡片 | [卡片布局](src/views/Home/components/ScrollSnapCarousel.vue) |
| 接口调用 | [页面 API](src/api/page.js) · [请求工具](src/utils/request.js) |

## 接口与部署

业务请求使用 POST 和 action。例如公开页面向 `/api/public/pages` 提交 `{"action":"detail","id":"YM_ABCDEFGHIJKLMNOPQR"}`。上传使用 multipart/form-data，图片和视频通过 GET 加载。

开发代理默认将 /api 转发到 http://localhost:3000。可在启动命令设置 VITE_API_BASE_URL。构建时 VITE_API_PREFIX 默认是 /api，配置由 [Vite](vite.config.js) 读取进程环境变量。

运行 `npm run build` 生成 dist。部署到 wulalaluo.top 时参考 [Nginx 配置](nginx.locations.conf)，将 /api/ 转发给后端，其他页面回退到 index.html。刷新分享页报 404 时先检查回退配置。

前端 Git 分支为 main，后端为 master。两个仓库分别提交和同步。

## 自动发布

[Cloud CI](.github/workflows/cloud-ci.yml) 在拉取请求和推送到 `main` 时执行生产构建并检查 dist/index.html。仅推送到 `main`、检查通过且仓库变量 `GREEN_DEPLOY_ENABLED` 为 `true` 时才会触发生产部署，包括仅修改文档的推送。手动运行工作流只执行检查。

在 [Actions](https://github.com/jarrtyme/front-end/actions/workflows/cloud-ci.yml) 中按提交 SHA 查看 `deploy` 任务。若显示 skipped，说明该次运行跳过了发布。

## 管理台弹窗与素材选择

- 弹窗共享标题、圆角、底部操作区及按钮主次样式。默认主操作靠右，取消为中性操作；删除等危险操作使用红色，仅执行删除时突出。
- 素材上传目标与列表筛选分开。素材分组弹窗中可创建分组，并从每一行的更多菜单进行重命名和删除。
- 页面搭建的素材选择器支持分组筛选、选中状态和确认添加；多素材组件可在同一次选择中添加多项，取消不修改原有素材。
- 响应式测试覆盖 320、390、600、768、850、851、1024、1440 像素；按钮按内容宽度排列，空间不足时自然换行。
