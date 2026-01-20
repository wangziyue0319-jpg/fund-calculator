// DOM元素
const fundCodeInput = document.getElementById('fundCode');
const fundNameInput = document.getElementById('fundName');
const purchaseAmountInput = document.getElementById('purchaseAmount');
const purchaseDateInput = document.getElementById('purchaseDate');
const purchaseNavInput = document.getElementById('purchaseNav');
const calculateBtn = document.getElementById('calculateBtn');
const resultSection = document.getElementById('resultSection');
const loading = document.getElementById('loading');
const errorMessage = document.getElementById('errorMessage');
const fundSuggestions = document.getElementById('fundSuggestions');

// 代理服务器地址
const PROXY_API = 'http://localhost:5000';

// 设置默认日期为今天
const today = new Date().toISOString().split('T')[0];
purchaseDateInput.value = today;
purchaseDateInput.max = today;

// 基金搜索防抖定时器
let searchTimer = null;

// 内置热门基金数据库
const builtInFunds = [
    { code: '000001', name: '华夏成长混合' },
    { code: '000011', name: '华夏大盘精选混合' },
    { code: '000021', name: '华夏优势增长股票' },
    { code: '000031', name: '华夏复兴混合' },
    { code: '000972', name: '华夏能源革新股票A' },
    { code: '001618', name: '华夏中证全指证券公司ETF' },
    { code: '001632', name: '华夏中证计算机ETF' },
    { code: '002001', name: '华夏回报混合A' },
    { code: '002011', name: '华夏红利混合' },
    { code: '003095', name: '中欧医疗健康混合A' },
    { code: '003834', name: '华夏中证新能源ETF联接A' },
    { code: '005827', name: '易方达蓝筹精选混合' },
    { code: '008903', name: '广发科技先锋混合' },
    { code: '009981', name: '兴全合兴两年封闭运作混合A' },
    { code: '010032', name: '易方达研究精选股票' },
    { code: '110011', name: '易方达中小盘混合' },
    { code: '110022', name: '易方达消费行业股票' },
    { code: '110029', name: '易方达价值成长混合' },
    { code: '110032', name: '易方达消费医药股票' },
    { code: '159915', name: '易方达创业板ETF' },
    { code: '159919', name: '易方达沪深300ETF' },
    { code: '159949', name: '易方达创业板50ETF' },
    { code: '161725', name: '招商中证白酒指数A' },
    { code: '161726', name: '招商中证白酒指数C' },
    { code: '163402', name: '兴全趋势投资混合' },
    { code: '163406', name: '兴全合润分级混合' },
    { code: '165508', name: '兴全合宜混合A' },
    { code: '163415', name: '兴全商业模式优选混合' },
    { code: '340001', name: '兴全可转债混合' },
    { code: '003095', name: '中欧医疗健康混合A' },
    { code: '004072', name: '中欧医疗健康混合C' },
    { code: '166002', name: '中欧新蓝筹混合A' },
    { code: '000961', name: '天弘沪深300ETF联接A' },
    { code: '070013', name: '嘉实优质企业混合' },
    { code: '161005', name: '富国天惠成长混合' },
    { code: '180012', name: '银华富裕主题混合' },
    { code: '202001', name: '南方稳健成长混合' },
    { code: '270002', name: '广发稳健增长混合' },
    { code: '519019', name: '国泰金鹰增长混合' },
    { code: '519066', name: '汇添富蓝筹稳健灵活配置混合' },
    { code: '519068', name: '汇添富焦点行业混合' },
    { code: '519087', name: '新华优选成长混合' },
    { code: '519697', name: '交银优势行业混合' },
    { code: '519702', name: '交银趋势混合' },
    { code: '519732', name: '交银定期支付双息平衡混合' },
    { code: '540006', name: '汇丰晋信低碳先锋股票' },
    { code: '590002', name: '中邮核心成长混合' },
    { code: '630010', name: '华商价值精选混合' },
    { code: '660005', name: '农银行业轮动混合' }
];

console.log('✅ 基金盈亏计算器已加载');
console.log('📡 使用代理服务器:', PROXY_API);

// ========== 获取基金当前净值（通过akshare）✅ ==========
async function getCurrentNav(fundCode) {
    console.log('🔍 获取当前净值:', fundCode);

    const apiUrl = `${PROXY_API}/api/fund/nav?code=${fundCode}`;

    try {
        const response = await fetch(apiUrl);
        if (!response.ok) throw new Error('网络请求失败');

        const data = await response.json();
        if (data.error) throw new Error(data.error);

        const nav = parseFloat(data.dwjz);
        console.log('✅ 获取当前净值成功:', nav);
        return { nav, name: data.name || fundCode };
    } catch (error) {
        console.error('❌ 获取当前净值失败:', error);
        throw error;
    }
}

// ========== 获取基金历史净值（通过akshare）✅ ==========
async function getHistoryNav(fundCode, startDate, endDate) {
    console.log('🔍 获取历史净值:', fundCode, startDate, '-', endDate);

    // 格式化日期为YYYYMMDD
    const formatDate = (dateStr) => dateStr.replace(/-/g, '');

    const apiUrl = `${PROXY_API}/api/fund/history?code=${fundCode}&start=${formatDate(startDate)}&end=${formatDate(endDate)}`;

    try {
        const response = await fetch(apiUrl);
        if (!response.ok) throw new Error('网络请求失败');

        const result = await response.json();
        if (result.error) throw new Error(result.error);

        if (!result.success || !result.data || result.data.length === 0) {
            throw new Error('该日期无历史净值数据');
        }

        // 返回指定日期的净值（如果有多条，取最后一条）
        const nav = result.data[result.data.length - 1].nav;
        console.log('✅ 获取历史净值成功:', nav, '日期:', result.data[result.data.length - 1].date);
        return nav;
    } catch (error) {
        console.error('❌ 获取历史净值失败:', error);
        throw error;
    }
}

// ========== 基金代码输入监听 ==========
fundCodeInput.addEventListener('input', (e) => {
    const value = e.target.value.trim();
    clearTimeout(searchTimer);

    if (value.length >= 1) {
        searchTimer = setTimeout(() => searchFunds(value), 300);
    } else {
        fundSuggestions.classList.remove('show');
    }
});

// 点击外部关闭建议列表
document.addEventListener('click', (e) => {
    if (!fundCodeInput.contains(e.target) && !fundSuggestions.contains(e.target)) {
        fundSuggestions.classList.remove('show');
    }
});

// ========== 搜索基金 ==========
function searchFunds(keyword) {
    console.log('🔍 搜索基金:', keyword);

    const filtered = builtInFunds.filter(fund =>
        fund.code.includes(keyword) ||
        fund.name.toLowerCase().includes(keyword.toLowerCase())
    ).slice(0, 15);

    if (filtered.length > 0) {
        displaySuggestions(filtered);
    } else {
        fundSuggestions.classList.remove('show');
    }
}

// 显示建议列表
function displaySuggestions(funds) {
    fundSuggestions.innerHTML = '';

    funds.forEach(fund => {
        const item = document.createElement('div');
        item.className = 'suggestion-item';
        item.innerHTML = `
            <span class="fund-code">${fund.code}</span>
            <span class="fund-name">${fund.name}</span>
        `;

        item.addEventListener('click', () => {
            console.log('👆 选择基金:', fund.code);
            selectFund(fund.code, fund.name);
        });

        fundSuggestions.appendChild(item);
    });

    fundSuggestions.classList.add('show');
}

// ========== 选择基金 ==========
async function selectFund(code, name) {
    console.log('📌 选择基金:', code, name);

    fundCodeInput.value = code;
    fundNameInput.value = name;
    fundSuggestions.classList.remove('show');

    // 清除之前的提示
    const oldHint = document.getElementById('nav-hint');
    if (oldHint) oldHint.remove();

    // 清空申购日净值
    purchaseNavInput.value = '';
    purchaseNavInput.style.color = '#333';

    // 添加提示
    const hint = document.createElement('small');
    hint.id = 'nav-hint';
    hint.style.cssText = 'display: block; color: #666; font-size: 0.85rem; margin-top: 4px;';
    hint.innerHTML = `💡 选择申购日期后将自动获取历史净值`;

    purchaseNavInput.parentNode.appendChild(hint);

    // 如果已经选择了日期，自动获取历史净值
    if (purchaseDateInput.value) {
        await autoFetchHistoryNav(code, purchaseDateInput.value);
    }
}

// ========== 自动获取历史净值 ==========
async function autoFetchHistoryNav(fundCode, date) {
    if (!fundCode || !date) return;

    const hint = document.getElementById('nav-hint');
    if (hint) {
        hint.innerHTML = `⏳ 正在获取 ${date} 的历史净值...`;
    }

    try {
        // 获取该日期的净值
        const nav = await getHistoryNav(fundCode, date, date);
        purchaseNavInput.value = nav;
        purchaseNavInput.style.color = '#28a745';

        if (hint) {
            hint.innerHTML = `✅ 已自动获取 ${date} 的历史净值`;
            hint.style.color = '#28a745';
        }

        console.log('✅ 自动获取历史净值成功:', nav);
    } catch (error) {
        console.error('❌ 自动获取历史净值失败:', error);

        if (hint) {
            hint.innerHTML = `⚠️ 无法自动获取 ${date} 的净值，请手动输入`;
            hint.style.color = '#dc3545';
        }

        purchaseNavInput.placeholder = '请手动输入申购日的基金净值';
        purchaseNavInput.style.color = '#333';
    }
}

// 日期变化时自动获取历史净值
purchaseDateInput.addEventListener('change', async () => {
    const fundCode = fundCodeInput.value.trim();
    const date = purchaseDateInput.value;

    if (fundCode && date) {
        await autoFetchHistoryNav(fundCode, date);
    }
});

// ========== 计算按钮 ==========
calculateBtn.addEventListener('click', async () => {
    console.log('💰 开始计算');

    hideError();
    resultSection.style.display = 'none';

    const fundCode = fundCodeInput.value.trim();
    const fundName = fundNameInput.value.trim();
    const amount = parseFloat(purchaseAmountInput.value);
    const date = purchaseDateInput.value;
    let purchaseNav = parseFloat(purchaseNavInput.value);

    // 验证
    if (!fundCode) {
        showError('请输入基金代码');
        return;
    }
    if (!fundName) {
        showError('请选择有效的基金');
        return;
    }
    if (!amount || amount <= 0) {
        showError('请输入有效的申购金额');
        return;
    }
    if (!date) {
        showError('请选择申购日期');
        return;
    }

    loading.style.display = 'block';

    try {
        // 如果没有手动输入净值，尝试自动获取
        if (!purchaseNav || purchaseNav <= 0) {
            console.log('📊 尝试自动获取历史净值...');
            try {
                purchaseNav = await getHistoryNav(fundCode, date, date);
                purchaseNavInput.value = purchaseNav;
                console.log('✅ 自动获取历史净值成功:', purchaseNav);
            } catch (error) {
                console.error('❌ 自动获取历史净值失败:', error);
                showError('无法自动获取历史净值，请手动输入');
                loading.style.display = 'none';
                return;
            }
        }

        // 获取当前真实净值
        console.log('📊 获取当前净值...');
        const currentData = await getCurrentNav(fundCode);
        const currentNav = currentData.nav;

        console.log('✅ 当前净值:', currentNav);
        console.log('✅ 申购日净值:', purchaseNav);

        // 计算结果
        displayResult({
            fundCode,
            fundName,
            amount,
            date,
            currentNav,
            purchaseNav
        });

    } catch (error) {
        console.error('❌ 计算错误:', error);
        showError(error.message || '获取净值数据失败');
    } finally {
        loading.style.display = 'none';
    }
});

// ========== 显示结果 ==========
function displayResult(data) {
    const { fundCode, fundName, amount, date, currentNav, purchaseNav } = data;

    const shares = amount / purchaseNav;
    const currentValue = shares * currentNav;
    const profitLoss = currentValue - amount;
    const returnRate = (profitLoss / amount) * 100;

    // 更新UI - 添加安全检查
    const elements = {
        'resultFundName': fundName,
        'resultFundCode': fundCode,
        'resultAmount': formatMoney(amount),
        'resultDate': formatDate(date),
        'resultPurchaseNav': purchaseNav.toFixed(4),
        'resultShares': shares.toFixed(2) + ' 份',
        'resultLatestNav': currentNav.toFixed(4),
        'resultCurrentValue': formatMoney(currentValue)
    };

    for (const [id, value] of Object.entries(elements)) {
        const element = document.getElementById(id);
        if (element) {
            element.textContent = value;
        } else {
            console.warn(`元素未找到: ${id}`);
        }
    }

    const profitLossElement = document.getElementById('resultProfitLoss');
    if (profitLossElement) {
        profitLossElement.textContent = (profitLoss >= 0 ? '+' : '') + formatMoney(profitLoss);
        profitLossElement.className = 'result-value ' + (profitLoss >= 0 ? 'profit' : 'loss');
    }

    const returnRateElement = document.getElementById('resultReturnRate');
    if (returnRateElement) {
        returnRateElement.textContent = (returnRate >= 0 ? '+' : '') + returnRate.toFixed(2) + '%';
        returnRateElement.className = 'result-value ' + (returnRate >= 0 ? 'profit' : 'loss');
    }

    const message = document.getElementById('resultMessage');
    if (message) {
        message.textContent = `💰 如果您在 ${formatDate(date)} 用 ${formatMoney(amount)} 买入该基金，现在将${profitLoss >= 0 ? '盈利' : '亏损'} ${formatMoney(Math.abs(profitLoss))}`;
    }

    resultSection.style.display = 'block';
    resultSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

    console.log('✅ 计算完成');
}

// ========== 工具函数 ==========
function formatMoney(amount) {
    return '¥' + amount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function formatDate(dateStr) {
    const date = new Date(dateStr);
    return date.toLocaleDateString('zh-CN', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

function showError(message) {
    errorMessage.textContent = message;
    errorMessage.style.display = 'block';
}

function hideError() {
    errorMessage.style.display = 'none';
}

// 回车键选择
fundCodeInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter' && fundSuggestions.querySelector('.suggestion-item')) {
        fundSuggestions.querySelector('.suggestion-item').click();
    }
});

// 页面加载完成
window.addEventListener('DOMContentLoaded', () => {
    console.log('✅ 基金盈亏计算器已就绪');
    console.log('📊 内置' + builtInFunds.length + '只基金数据');
    console.log('🔗 使用AKSHARE API获取真实基金数据');
    console.log('✅ 当前净值：自动获取');
    console.log('✅ 历史净值：自动获取（通过AKSHARE）');
    console.log('📈 所有数据均来自真实API，无估算');
});
