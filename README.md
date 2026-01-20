# 基金盈亏计算器 📈

基于AKSHARE的基金盈亏计算器，自动获取真实基金数据，实时计算投资收益。

## 功能特性

- ✅ **当前净值自动获取** - 通过AKSHARE API实时获取
- ✅ **历史净值自动获取** - 支持任意历史日期查询
- ✅ **盈亏自动计算** - 实时计算盈亏金额和收益率
- ✅ **真实数据源** - 所有数据均来自官方API，无估算
- ✅ **内置热门基金** - 支持50+热门基金快速选择

## 技术栈

- **前端**: HTML5 + CSS3 + JavaScript
- **后端**: Python Flask + AKSHARE
- **数据源**: 东方财富网（通过AKSHARE）

## 安装运行

### 1. 安装依赖

```bash
pip install flask flask-cors akshare pandas
```

### 2. 启动后端API服务

```bash
python fund_api_server.py
```

服务将在 `http://localhost:5000` 启动

### 3. 打开前端页面

直接在浏览器中打开 `index.html` 文件

## 使用方法

1. **输入基金代码或名称** - 例如："000001" 或 "华夏"
2. **选择基金** - 从下拉列表中选择
3. **选择申购日期** - 系统自动获取历史净值
4. **点击"计算收益"** - 查看盈亏结果

## API接口

### 获取当前净值
```
GET /api/fund/nav?code=000001
```

### 获取历史净值
```
GET /api/fund/history?code=000001&start=20240101&end=20240131
```

### 搜索基金
```
GET /api/fund/search?k=华夏
```

## 项目结构

```
fund-calculator/
├── index.html           # 前端页面
├── style.css            # 样式文件
├── script.js            # 前端逻辑
├── fund_api_server.py   # Flask后端API
├── proxy-server.js      # Node.js代理（已弃用）
├── .gitignore           # Git忽略文件
└── README.md            # 项目说明
```

## 注意事项

- 需要安装Python 3.7+
- 需要网络连接以获取实时数据
- 历史数据准确性取决于AKSHARE数据源

## 许可证

MIT License

## 致谢

- [AKSHARE](https://github.com/akfamily/akshare) - 中国金融数据接口库
- 东方财富网 - 数据来源
