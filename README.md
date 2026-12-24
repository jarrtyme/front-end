# Vue3 官网项目

基于 Vue3 + Pinia + Element Plus + Vite + Sass 搭建的现代化官网项目。

## 技术栈

- **Vue 3** - 渐进式 JavaScript 框架
- **Pinia** - 状态管理
- **Element Plus** - UI 组件库（自动导入）
- **Vite** - 下一代前端构建工具
- **Sass** - CSS 预处理器
- **unplugin-auto-import** - 自动导入 Vue API
- **unplugin-vue-components** - 自动导入组件
- **Prettier** - 代码格式化工具

## 特性

- ✅ Vue3 Composition API + Setup 语法糖
- ✅ Pinia 状态管理
- ✅ Element Plus 组件自动导入
- ✅ Vue API 自动导入（ref、reactive、computed 等）
- ✅ Sass 全局变量支持
- ✅ 路径别名配置（@ 指向 src）
- ✅ 路由配置
- ✅ 前端代理配置
- ✅ Prettier 代码格式化
- ✅ 可视化菜单权限配置（支持用户级勾选与模板管理）

## 项目结构

```
wdmlzff/
├── public/              # 静态资源（直接复制到构建输出）
│   ├── favicon.ico     # 网站图标
│   └── robots.txt      # 搜索引擎爬虫配置
├── src/
│   ├── api/            # API 接口
│   ├── assets/         # 资源文件（需通过 import 导入）
│   ├── components/     # 组件
│   ├── stores/         # Pinia stores
│   ├── router/         # 路由配置
│   ├── utils/          # 工具函数
│   ├── views/          # 页面视图
│   ├── styles/         # 全局样式（Sass）
│   │   ├── main.scss   # 主样式文件
│   │   └── variables.scss # Sass 变量
│   ├── App.vue         # 根组件
│   └── main.js         # 入口文件
├── index.html
├── package.json
├── vite.config.js      # Vite配置
├── jsconfig.json       # JavaScript配置
└── README.md
```

## 快速开始

### 安装依赖

```bash
npm install
```

### 开发

```bash
npm run dev
```

### 构建

```bash
npm run build
```

### 预览

```bash
npm run preview
```

## 使用说明

### 自动导入

项目已配置自动导入，无需手动导入：

- **Vue API**: `ref`、`reactive`、`computed`、`watch` 等可直接使用
- **Vue Router**: `useRoute`、`useRouter` 等可直接使用
- **Pinia**: `defineStore`、`storeToRefs` 等可直接使用
- **Element Plus**: 组件可直接使用，无需导入

### Sass 变量

在 `src/styles/variables.scss` 中定义全局变量，可在任何 `.vue` 文件中直接使用：

```scss
.my-component {
  color: $primary-color;
}
```

### 路径别名

使用 `@` 指向 `src` 目录：

```javascript
import { useAppStore } from '@/stores'
import Home from '@/views/Home.vue'
```

### Public 文件夹

`public` 文件夹用于存放静态资源，这些文件会被直接复制到构建输出的根目录，可以通过绝对路径访问：

- **favicon.ico** - 网站图标，通过 `/favicon.ico` 访问
- **robots.txt** - 搜索引擎爬虫配置，通过 `/robots.txt` 访问
- **其他静态文件** - 如 `logo.png`，通过 `/logo.png` 访问

**与 `src/assets` 的区别**：

- `public/` - 文件不会被 Vite 处理，直接复制到输出目录，适合 favicon、robots.txt 等
- `src/assets/` - 文件会被 Vite 处理（压缩、优化等），适合图片、字体等资源

### API 配置

项目使用环境变量来配置 API 基础路径，支持不同环境的配置：

- **`.env`** - 默认配置（所有环境都会加载）
- **`.env.development`** - 开发环境配置
- **`.env.production`** - 生产环境配置

#### 当前配置

- **开发环境** (`VITE_API_PREFIX=/api`) - 使用相对路径，通过 Vite 代理到本地后端
- **生产环境** (`VITE_API_PREFIX=https://www.wdmlzffonline.top/api`) - 直接访问生产环境的后台服务

#### 修改配置

如果需要修改 API 地址，编辑对应的 `.env` 文件：

```bash
# 修改生产环境 API 地址
VITE_API_PREFIX=https://www.wdmlzffonline.top/api
```

### 前端代理

项目已配置开发环境代理，所有 `/api` 开头的请求会被代理到后端服务器。

配置位置：`vite.config.js` 中的 `server.proxy`

### 代码格式化

使用 Prettier 进行代码格式化：

```bash
# 格式化所有代码
npm run format

# 检查代码格式
npm run format:check
```

## 开发规范

- 使用 Setup 语法糖编写组件
- 遵循 Vue3 Composition API 最佳实践
- 使用 Pinia 进行状态管理
- 使用 Prettier 格式化代码

## Vue 站点和管理后台

公开页面和 /admin 都由 Vue Router 管理。在 back-end 运行 npm run dev 后，在 front-end 运行 npm run dev，浏览器打开 http://localhost:8080/admin 。开发代理保留 /api 前缀并转发到 Next.js 的 3000 端口。

生产部署使用 npm run build，将 dist 作为 wulalaluo.top 的站点根目录。参考 nginx.locations.conf 配置同源 /api/ 转发和 Vue 路由回退。上传大小还受 Nginx 的 client_max_body_size 限制，按部署环境配置。默认使用同源 /api，可用构建进程环境变量 VITE_API_PREFIX 覆盖。

页面创建后，数据库主键就是地址中的 YM_ 加 18 位大写字母。公开分享链接示例为 https://wulalaluo.top/jok/YM_ABCDEFGHIJKLMNOPQR 。只有已发布且启用的页面可访问。
