import React from 'react';
import Chart from 'react-apexcharts';
import { motion } from 'framer-motion';

export const ModernApexChart = ({ data, title, dataKey, color = '#17493E' }) => {
  const options = {
    chart: {
      id: 'activity-chart',
      toolbar: { show: false },
      background: 'transparent',
      sparkline: { enabled: false },
    },
    colors: [color],
    stroke: {
      curve: 'smooth',
      width: 3,
      colors: ['#DAF4E9'],
    },
    fill: {
      type: 'gradient',
      gradient: {
        shadeIntensity: 1,
        opacityFrom: 0.6,
        opacityTo: 0.1,
        stops: [0, 90, 100],
        colorStops: [
          {
            offset: 0,
            color: color,
            opacity: 0.6
          },
          {
            offset: 100,
            color: '#203A31',
            opacity: 0.1
          }
        ]
      },
    },
    markers: {
      size: 5,
      colors: ['#DAF4E9'],
      strokeColors: '#17493E',
      strokeWidth: 2,
      hover: { size: 7 }
    },
    dataLabels: { enabled: false },
    xaxis: {
      categories: data.map(d => d.name),
      labels: {
        style: {
          colors: '#DAF4E9',
          fontSize: '12px',
          fontWeight: 600,
        }
      },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: {
      labels: {
        style: {
          colors: '#DAF4E9',
          fontSize: '12px',
          fontWeight: 600,
        }
      }
    },
    grid: {
      borderColor: 'rgba(218, 244, 233, 0.1)',
      strokeDashArray: 4,
    },
    tooltip: {
      theme: 'dark',
      style: { fontSize: '12px' },
      x: { show: true },
      y: { title: { formatter: () => `${dataKey}: ` } }
    },
  };

  const series = [{
    name: dataKey,
    data: data.map(d => d[dataKey])
  }];

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5 }}
      className="bg-[#0F1715]/40 backdrop-blur-2xl rounded-3xl border border-[#DAF4E9]/10 p-7 shadow-2xl overflow-hidden group hover:border-[#DAF4E9]/20 transition-all"
    >
      <div className="flex items-center justify-between mb-8">
        <h3 className="text-[#DAF4E9] text-xl font-bold tracking-tight">{title}</h3>
      </div>
      <Chart options={options} series={series} type="area" height={300} />
      
      {/* Decorative Glow */}
      <div className="absolute top-0 right-0 -mr-16 -mt-16 w-32 h-32 bg-[#17493E] opacity-10 blur-3xl pointer-events-none rounded-full" />
    </motion.div>
  );
};
