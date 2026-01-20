#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
基金数据API服务 - 使用akshare获取真实数据
"""

from flask import Flask, jsonify, request
from flask_cors import CORS
import akshare as ak
import pandas as pd
from datetime import datetime
import traceback

app = Flask(__name__)
CORS(app)

print("=" * 50)
print("[START] Fund API Server with AKSHARE")
print("=" * 50)

@app.route('/api/fund/nav', methods=['GET'])
def get_current_nav():
    """获取基金当前净值"""
    try:
        fund_code = request.args.get('code')
        if not fund_code:
            return jsonify({'error': 'Missing fund code'}), 400

        print(f'[FETCH] Current NAV: {fund_code}')

        # 使用akshare获取基金实时数据
        fund_info = ak.fund_open_fund_info_em(symbol=fund_code, indicator='单位净值走势')

        if fund_info is None or fund_info.empty:
            return jsonify({'error': 'Fund not found'}), 404

        # 获取最新一行数据
        latest = fund_info.iloc[-1]

        # 提取净值 - 列名是中文
        nav_date = latest.iloc[0]  # 净值日期
        nav_value = float(latest.iloc[1])  # 单位净值

        result = {
            'fundcode': fund_code,
            'name': fund_code,
            'jzrq': str(nav_date),
            'dwjz': nav_value,
            'gsz': nav_value,
            'gszzl': 0,
            'gztime': datetime.now().strftime('%Y-%m-%d %H:%M')
        }

        print(f'[OK] Current NAV: {result["dwjz"]}')
        return jsonify(result)

    except Exception as e:
        print(f'[ERROR] Failed to get current NAV: {str(e)}')
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500


@app.route('/api/fund/history', methods=['GET'])
def get_history_nav():
    """获取基金历史净值"""
    try:
        fund_code = request.args.get('code')
        start_date = request.args.get('start') or request.args.get('startDate')
        end_date = request.args.get('end') or request.args.get('endDate')

        if not fund_code:
            return jsonify({'error': 'Missing fund code'}), 400
        if not start_date or not end_date:
            return jsonify({'error': 'Missing date parameters'}), 400

        # 格式化日期 (YYYYMMDD -> YYYY-MM-DD)
        start_date_formatted = f"{start_date[0:4]}-{start_date[4:6]}-{start_date[6:8]}"
        end_date_formatted = f"{end_date[0:4]}-{end_date[4:6]}-{end_date[6:8]}"

        print(f'[FETCH] History NAV: {fund_code}')
        print(f'[DATE] Range: {start_date_formatted} to {end_date_formatted}')

        # 使用akshare获取基金历史净值数据
        fund_data = ak.fund_open_fund_info_em(
            symbol=fund_code,
            indicator='单位净值走势'
        )

        if fund_data is None or fund_data.empty:
            return jsonify({
                'error': 'No historical data found for this fund',
                'message': 'Please check the fund code'
            }), 404

        print(f'[INFO] Total records: {len(fund_data)}')

        # 过滤日期范围 - 第一列是净值日期
        date_col = fund_data.columns[0]
        nav_col = fund_data.columns[1]  # 单位净值

        # 确保日期列是字符串格式
        fund_data[date_col] = fund_data[date_col].astype(str)

        fund_data_filtered = fund_data[
            (fund_data[date_col] >= start_date_formatted) &
            (fund_data[date_col] <= end_date_formatted)
        ]

        if fund_data_filtered.empty:
            return jsonify({
                'error': 'No data in this date range',
                'message': f'No NAV data from {start_date_formatted} to {end_date_formatted}',
                'hint': 'Please check if the date range is valid'
            }), 404

        # 转换为前端需要的格式
        history_list = []
        for _, row in fund_data_filtered.iterrows():
            history_list.append({
                'date': str(row[date_col]),
                'nav': float(row[nav_col])
            })

        print(f'[OK] Found {len(history_list)} historical records')

        return jsonify({
            'success': True,
            'fundCode': fund_code,
            'startDate': start_date,
            'endDate': end_date,
            'total': len(history_list),
            'data': history_list
        })

    except Exception as e:
        print(f'[ERROR] Failed to get historical NAV: {str(e)}')
        traceback.print_exc()
        return jsonify({
            'error': 'Failed to get historical data',
            'message': str(e),
            'details': traceback.format_exc()
        }), 500


@app.route('/api/fund/search', methods=['GET'])
def search_funds():
    """搜索基金 - 使用内置数据库"""
    keyword = request.args.get('k')

    if not keyword:
        return jsonify({'error': 'Missing keyword'}), 400

    # 内置热门基金数据库
    built_in_funds = [
        {'code': '000001', 'name': '华夏成长混合'},
        {'code': '000011', 'name': '华夏大盘精选混合'},
        {'code': '003095', 'name': '中欧医疗健康混合A'},
        {'code': '110022', 'name': '易方达消费行业股票'},
        {'code': '161725', 'name': '招商中证白酒指数A'},
    ]

    filtered = [f for f in built_in_funds if keyword in f['code'] or keyword in f['name']]

    return jsonify({'data': filtered})


@app.route('/api/health', methods=['GET'])
def health_check():
    """健康检查"""
    return jsonify({
        'status': 'ok',
        'service': 'Fund API Server with AKSHARE',
        'timestamp': datetime.now().isoformat()
    })


if __name__ == '__main__':
    print('')
    print('[API] Endpoints:')
    print('  - NAV: http://localhost:5000/api/fund/nav?code=000001')
    print('  - History: http://localhost:5000/api/fund/history?code=000001&start=20240101&end=20240131')
    print('  - Search: http://localhost:5000/api/fund/search?k=华夏')
    print('  - Health: http://localhost:5000/api/health')
    print('')
    print('[RUNNING] Server started on port 5000')
    print('=' * 50)
    print('')

    app.run(host='0.0.0.0', port=5000, debug=False)
