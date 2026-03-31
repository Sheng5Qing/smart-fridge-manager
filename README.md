# 智能冰箱管家

一款 Android 食材管理应用，帮助你追踪冰箱里的食材，减少浪费。

## 功能

- **手动录入** — 添加食材名称、规格、分类、到期日、备注
- **拍照识别** — 拍照或从相册选图，AI 自动识别食材信息（支持阿里云百炼 / 小米 MiMo）
- **库存管理** — 按到期日排序，支持搜索和分类筛选
- **临期提醒** — 可配置提前提醒天数，每日本地推送通知
- **统计图表** — 过期/丢弃趋势折线图 + 库存分类饼图
- **消耗记录** — 标记食材为已吃完/丢弃，计入统计
- **分类管理** — 9 个默认分类，支持自定义添加

## 截图

| 首页 | 库存 | 统计 | 设置 |
|------|------|------|------|
| 统计卡片 + 临期列表 | 搜索 + 分类筛选 | 折线图 + 饼图 | AI 配置 + 分类管理 |

## 技术栈

| 组件 | 技术 |
|------|------|
| 框架 | React Native + Expo SDK 54 |
| 语言 | TypeScript |
| 导航 | expo-router |
| 数据库 | SQLite (expo-sqlite) |
| 图表 | react-native-chart-kit |
| 相机 | expo-camera + expo-image-picker |
| AI 识别 | 阿里云百炼 (qwen-vl-max) / MiMo (mimo-v2-omni) |
| 通知 | expo-notifications |

## 快速开始

### 环境要求

- Node.js 18+
- Android SDK (API 35+)
- JDK 17

### 安装运行

```bash
# 安装依赖
npm install

# 开发模式（需要 Expo Go 或 dev client）
npx expo start

# 本地编译 APK
npx expo prebuild --platform android --clean
cd android && ./gradlew assembleRelease
# APK 输出: android/app/build/outputs/apk/release/app-release.apk

# 云端编译 APK（需要 Expo 账号）
eas build -p android --profile preview
```

### 运行测试

```bash
npx jest
```

## AI 拍照识别配置

应用支持两个 AI 提供商，在设置页面切换：

**阿里云百炼**
- 获取 API Key: https://bailian.console.aliyun.com
- 默认模型: `qwen-vl-max`

**MiMo (小米内网)**
- 获取 API Key: https://llm.mioffice.cn/apikey
- 默认模型: `xiaomi/mimo-v2-omni`
- 需连接小米内网

## 项目结构

```
├── app/                    # 页面（expo-router 文件路由）
│   ├── (tabs)/             # 底部 Tab 页面
│   │   ├── index.tsx       # 首页仪表盘
│   │   ├── inventory.tsx   # 库存列表
│   │   ├── stats.tsx       # 统计图表
│   │   └── settings.tsx    # 设置
│   ├── add-item.tsx        # 添加/编辑食材
│   ├── scan.tsx            # 拍照识别
│   └── item/[id].tsx       # 食材详情
├── components/             # 可复用组件
├── database/               # SQLite 数据层
├── utils/                  # 工具函数（日期、OCR、通知、VLM API）
├── constants/              # 颜色主题、默认分类
└── __tests__/              # 单元测试
```

## License

MIT
