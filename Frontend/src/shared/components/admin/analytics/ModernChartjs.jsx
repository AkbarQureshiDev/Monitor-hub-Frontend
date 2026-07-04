import React from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import { motion } from 'framer-motion';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

export const ModernChartjs = ({ data, title }) => {
  const chartData = {
    labels: data.map(d => d.name),
    datasets: [
      {
        label: 'Completed',
        data: data.map(d => d.completed),
        backgroundColor: '#DAF4E9',
        borderRadius: 8,
        borderSkipped: false,
      },
      {
        label: 'Pending',
        data: data.map(d => d.pending),
        backgroundColor: '#FFAF3F',
        borderRadius: 8,
        borderSkipped: false,
      },
      {
        label: 'Overdue',
        data: data.map(d => d.overdue),
        backgroundColor: '#FB590B',
        borderRadius: 8,
        borderSkipped: false,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
        labels: {
          color: '#DAF4E9',
          font: { weight: 'bold', family: 'Poppins' },
          usePointStyle: true,
          padding: 20
        },
      },
      tooltip: {
        backgroundColor: '#17493E',
        titleColor: '#DAF4E9',
        bodyColor: '#DAF4E9',
        borderColor: 'rgba(218, 244, 233, 0.2)',
        borderWidth: 1,
        padding: 12,
        cornerRadius: 12,
        displayColors: true,
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: '#DAF4E9', font: { weight: '600' } }
      },
      y: {
        grid: { color: 'rgba(218, 244, 233, 0.05)' },
        ticks: { color: '#DAF4E9', font: { weight: '600' } }
      },
    },
    animation: {
      duration: 2000,
      easing: 'easeOutQuart'
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, delay: 0.1 }}
      className="bg-[#0F1715]/40 backdrop-blur-2xl rounded-3xl border border-[#DAF4E9]/10 p-7 shadow-2xl overflow-hidden hover:border-[#DAF4E9]/20 transition-all"
    >
      <div className="flex items-center justify-between mb-8">
        <h3 className="text-[#DAF4E9] text-xl font-bold tracking-tight">{title}</h3>
      </div>
      <div style={{ height: 300 }}>
        <Bar options={options} data={chartData} />
      </div>
    </motion.div>
  );
};
