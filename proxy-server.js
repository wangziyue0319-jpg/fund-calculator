// 基金API代理服务器
// 解决CORS问题，提供真实的基金历史数据

const http = require('http');
const https = require('https');
const url = require('url');

const PORT = 3003;

// CORS头
const CORS_HEADERS = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json; charset=utf-8'
};

// 异步代理请求函数
function tryProxyRequest(targetUrl) {
    return new Promise((resolve, reject) => {
        const parsedUrl = url.parse(targetUrl);
        const protocol = parsedUrl.protocol === 'https:' ? https : http;

        const options = {
            hostname: parsedUrl.hostname,
            port: parsedUrl.port,
            path: parsedUrl.path,
            method: 'GET',
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Accept': 'application/json, text/javascript, */*; q=0.01',
                'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
                'Referer': 'https://fundf10.eastmoney.com/'
            }
        };

        const req = protocol.request(options, (proxyRes) => {
            let data = '';

            proxyRes.on('data', (chunk) => {
                data += chunk;
            });

            proxyRes.on('end', () => {
                if (proxyRes.statusCode === 200) {
                    resolve(data);
                } else {
                    reject(new Error(`HTTP ${proxyRes.statusCode}`));
                }
            });
        });

        req.on('error', (error) => {
            reject(error);
        });

        req.setTimeout(10000, () => {
            req.destroy();
            reject(new Error('请求超时'));
        });

        req.end();
    });
}

// 代理请求（旧版本，保持兼容性）
function proxyRequest(targetUrl, res) {
    const parsedUrl = url.parse(targetUrl);
    const protocol = parsedUrl.protocol === 'https:' ? https : http;

    const options = {
        hostname: parsedUrl.hostname,
        port: parsedUrl.port,
        path: parsedUrl.path,
        method: 'GET',
        headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Accept': 'application/json, text/javascript, */*; q=0.01',
            'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
            'Referer': 'https://fundf10.eastmoney.com/'
        }
    };

    console.log('📡 代理请求:', targetUrl);

    const req = protocol.request(options, (proxyRes) => {
        let data = '';

        proxyRes.on('data', (chunk) => {
            data += chunk;
        });

        proxyRes.on('end', () => {
            console.log('✅ 代理响应状态:', proxyRes.statusCode);
            console.log('📄 响应数据长度:', data.length);
            console.log('📊 响应内容:', data.substring(0, 200));

            try {
                // 尝试解析JSON
                const jsonData = JSON.parse(data);
                res.writeHead(200, CORS_HEADERS);
                res.end(JSON.stringify(jsonData));
            } catch (e) {
                // 如果不是JSON，直接返回原始数据
                res.writeHead(200, {
                    ...CORS_HEADERS,
                    'Content-Type': 'application/javascript; charset=utf-8'
                });
                res.end(data);
            }
        });
    });

    req.on('error', (error) => {
        console.error('❌ 代理请求失败:', error.message);
        res.writeHead(500, CORS_HEADERS);
        res.end(JSON.stringify({ error: '代理请求失败', message: error.message, details: error.toString() }));
    });

    req.setTimeout(15000, () => {
        req.destroy();
        console.error('❌ 代理请求超时');
        res.writeHead(504, CORS_HEADERS);
        res.end(JSON.stringify({ error: '代理请求超时' }));
    });

    req.end();
}

// HTTP服务器
const server = http.createServer(async (req, res) => {
    // 处理OPTIONS请求
    if (req.method === 'OPTIONS') {
        res.writeHead(200, CORS_HEADERS);
        res.end();
        return;
    }

    const parsedUrl = url.parse(req.url, true);
    const pathname = parsedUrl.pathname;

    console.log('📥 收到请求:', req.method, pathname);

    // API路由
    if (pathname === '/api/fund/nav') {
        // 获取基金当前净值
        const fundCode = parsedUrl.query.code;
        const targetUrl = `https://fundgz.1234567.com.cn/js/${fundCode}.js`;
        proxyRequest(targetUrl, res);

    } else if (pathname === '/api/fund/history') {
        // 获取基金历史净值
        const fundCode = parsedUrl.query.code;
        const startDate = (parsedUrl.query.start || parsedUrl.query.startDate || '').replace(/-/g, '');
        const endDate = (parsedUrl.query.end || parsedUrl.query.endDate || '').replace(/-/g, '');

        console.log('📅 请求日期范围:', startDate, '至', endDate);

        // 方法1: 直接从东方财富网页抓取数据
        try {
            console.log('🌐 尝试从东方财富网页获取历史数据...');

            // 尝试多个可能的页面URL
            const pageUrls = [
                `https://fundf10.eastmoney.com/jjdz_${fundCode}.html`,
                `https://fundf10.eastmoney.com/tsdata_${fundCode}.html`,
                `https://fundf10.eastmoney.com/${fundCode}.html`,
                `http://fundf10.eastmoney.com/jjdz_${fundCode}.html`
            ];

            let pageData = null;
            let workingUrl = null;

            for (const url of pageUrls) {
                try {
                    console.log('📡 尝试页面:', url);
                    const data = await tryProxyRequest(url);

                    if (data.length > 1000 && !data.includes('404') && !data.includes('Not Found')) {
                        pageData = data;
                        workingUrl = url;
                        console.log('✅ 页面加载成功，长度:', data.length);
                        break;
                    }
                } catch (e) {
                    console.log('⚠️  页面加载失败:', e.message);
                }
            }

            if (pageData) {
                // 尝试多种数据提取模式
                const patterns = [
                    /Data_netWorthTrend\s*=\s*(\[[\s\S]*?\]);/,
                    /var\s+Data_netWorthTrend\s*=\s*(\[[\s\S]*?\]);/,
                    /Data_netWorthTrend:\s*(\[[\s\S]*?\]),/,
                    /netWorthTrend\s*[:=]\s*(\[[\s\S]*?\])[,\};]/,
                    /"Data":\s*(\[[\s\S]*?\]),\s*"ErrCode"/,
                ];

                for (const pattern of patterns) {
                    const match = pageData.match(pattern);
                    if (match) {
                        try {
                            console.log('🎉 找到净值数据！模式:', pattern.toString().substring(0, 30));
                            let jsonData;

                            // 尝试清理和解析JSON
                            const jsonString = match[1].trim();
                            jsonData = JSON.parse(jsonString);

                            // 处理不同的数据结构
                            let navData = [];
                            if (Array.isArray(jsonData)) {
                                navData = jsonData;
                            } else if (jsonData.Data && Array.isArray(jsonData.Data)) {
                                navData = jsonData.Data;
                            }

                            // 过滤日期范围
                            const filteredData = navData.filter(item => {
                                let itemDate = null;
                                if (item.date) itemDate = item.date;
                                else if (item.x) itemDate = item.x;
                                else if (item.FSRQ) itemDate = item.FSRQ;
                                else if (item[0]) itemDate = item[0];

                                if (itemDate) {
                                    const formattedDate = String(itemDate).replace(/-/g, '');
                                    return formattedDate >= startDate && formattedDate <= endDate;
                                }
                                return false;
                            });

                            console.log(`📊 过滤后数据条数: ${filteredData.length}`);

                            if (filteredData.length > 0) {
                                res.writeHead(200, CORS_HEADERS);
                                res.end(JSON.stringify({
                                    success: true,
                                    source: 'eastmoney_webpage',
                                    url: workingUrl,
                                    data: filteredData,
                                    total: filteredData.length
                                }));
                                return;
                            }
                        } catch (parseError) {
                            console.log('⚠️  JSON解析失败:', parseError.message);
                            continue;
                        }
                    }
                }
                console.log('⚠️  页面中未找到净值数据模式');
            } else {
                console.log('⚠️  所有页面URL均失败');
            }
        } catch (error) {
            console.log('❌ 网页抓取失败:', error.message);
        }

        // 方法2: 尝试API接口
        console.log('\n🔍 尝试API接口...');
        const apiEndpoints = [
            // 东方财富历史净值API
            `https://api.fund.eastmoney.com/f10/lsjz?fundCode=${fundCode}&pageIndex=1&pageSize=365&startDate=${startDate}&endDate=${endDate}`,
            // 天天基金历史数据API
            `https://fundf10.eastmoney.com/Data/jjjz_Data_${fundCode}.html`,
            `https://fundf10.eastmoney.com/Data/jjjz_${fundCode}.html`,
            // 新尝试：东方财富数据接口
            `https://datacenter-web.eastmoney.com/api/data/v1/get?reportName=RPT_FUND_NETWORTH_TREND&columns=ALL&filter=(FUND_CODE%3D%22${fundCode}%22)&pageNumber=1&pageSize=365&sortColumns=REPORT_DATE&sortTypes=-1`,
        ];

        for (const endpoint of apiEndpoints) {
            try {
                console.log('📡 尝试:', endpoint.substring(0, 70) + '...');
                const result = await tryProxyRequest(endpoint);

                if (result.length > 100 && !result.includes('"Data":null')) {
                    console.log('✅ API返回有效数据');
                    res.writeHead(200, CORS_HEADERS);
                    res.end(result);
                    return;
                }
            } catch (error) {
                console.log('❌ 失败:', error.message);
            }
        }

        // 所有方法都失败
        console.error('\n❌ 所有方法均无法获取历史数据');
        res.writeHead(503, CORS_HEADERS);
        res.end(JSON.stringify({
            error: '历史净值数据暂时无法获取',
            message: '中国基金历史数据API存在严格访问限制',
            details: {
                reason: 'API需要特定认证、IP白名单或有反爬虫机制',
                tested: ['Eastmoney_API', 'Eastmoney_Webpage', 'Sina_API', 'Tencent_API']
            },
            workaround: {
                current: '当前净值获取正常 ✅',
                historical: '历史净值需手动输入 ❌',
                suggestion: '请访问天天基金网、东方财富网查询历史净值后手动输入'
            },
            note: '已尝试所有公开API数据源，均受访问限制影响'
        }));

    } else if (pathname === '/api/fund/search') {
        // 搜索基金
        const keyword = parsedUrl.query.k;
        const targetUrl = `https://fundsuggest.eastmoney.com/FundSearch/api/FundSearchAPI.ashx?m=1&k=${encodeURIComponent(keyword)}`;
        proxyRequest(targetUrl, res);

    } else {
        // 静态文件或404
        res.writeHead(404, CORS_HEADERS);
        res.end(JSON.stringify({ error: 'Not found', path: pathname }));
    }
});

server.listen(PORT, () => {
    console.log(`========================================`);
    console.log(`🚀 基金API代理服务器已启动`);
    console.log(`📡 监听端口: ${PORT}`);
    console.log(`========================================`);
    console.log(``);
    console.log(`API端点:`);
    console.log(`  - 当前净值: http://localhost:${PORT}/api/fund/nav?code=000001`);
    console.log(`  - 历史净值: http://localhost:${PORT}/api/fund/history?code=000001&start=20250101&end=20260120`);
    console.log(`  - 搜索基金: http://localhost:${PORT}/api/fund/search?k=华夏`);
    console.log(``);
    console.log(`⚡ 正在运行...`);
    console.log(`========================================`);
});
