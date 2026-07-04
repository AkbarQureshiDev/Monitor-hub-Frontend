import React from 'react';
import ReactECharts from 'echarts-for-react';
import { motion } from 'framer-motion';

export const ModernECharts = ({ data, title }) => {
  const option = {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'axis',
      backgroundColor: '#17493E',
      borderColor: 'rgba(218, 244, 233, 0.2)',
      textStyle: { color: '#DAF4E9' },
      axisPointer: { type: 'shadow' }
    },
    legend: {
      data: ['Paid', 'Unpaid', 'Collection Rate'],
      textStyle: { color: '#DAF4E9', fontWeight: 'bold' },
      top: 0
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      data: data.map(d => d.month),
      axisLine: { lineStyle: { color: 'rgba(218, 244, 233, 0.2)' } },
      axisLabel: { color: '#DAF4E9', fontWeight: '600' }
    },
    yAxis: [
      {
        type: 'value',
        name: 'Amount',
        axisLine: { lineStyle: { color: 'rgba(218, 244, 233, 0.2)' } },
        axisLabel: { color: '#DAF4E9', fontWeight: '600' },
        splitLine: { lineStyle: { color: 'rgba(218, 244, 233, 0.05)' } }
      },
      {
        type: 'value',
        name: 'Rate (%)',
        min: 0,
        max: 100,
        axisLine: { lineStyle: { color: 'rgba(218, 244, 233, 0.2)' } },
        axisLabel: { color: '#FFAF3F', fontWeight: '600' },
        splitLine: { show: false }
      }
    ],
    series: [
      {
        name: 'Paid',
        type: 'bar',
        stack: 'total',
        data: data.map(d => d.paid),
        emphasis: { focus: 'series' },
        itemStyle: {
          borderRadius: [4, 4, 0, 0],
          color: {
            type: 'linear',
            x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [{ offset: 0, color: '#DAF4E9' }, { offset: 1, color: '#17493E' }]
          }
        }
      },
      {
        name: 'Unpaid',
        type: 'bar',
        stack: 'total',
        data: data.map(d => d.unpaid),
        itemStyle: { color: '#D75D04' },
        emphasis: { focus: 'series' }
      },
      {
        name: 'Collection Rate',
        type: 'line',
        yAxisIndex: 1,
        data: data.map(d => d.total > 0 ? Math.round((d.paid / d.total) * 100) : 0),
        itemStyle: { color: '#FFAF3F' },
        lineStyle: { width: 3, shadowBlur: 10, shadowColor: '#FFAF3F' },
        smooth: true
      }
    ]
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, delay: 0.2 }}
      className="bg-[#0F1715]/40 backdrop-blur-2xl rounded-3xl border border-[#DAF4E9]/10 p-7 shadow-2xl overflow-hidden hover:border-[#DAF4E9]/20 transition-all"
    >
      <div className="flex items-center justify-between mb-8">
        <h3 className="text-[#DAF4E9] text-xl font-bold tracking-tight">{title}</h3>
      </div>
      <ReactECharts option={option} style={{ height: 300 }} />
    </motion.div>
  );
};
