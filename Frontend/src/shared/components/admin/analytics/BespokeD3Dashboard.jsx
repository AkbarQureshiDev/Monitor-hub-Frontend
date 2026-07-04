import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { motion } from 'framer-motion';

export const BespokeD3Dashboard = ({ stats, title }) => {
  const d3Container = useRef(null);

  useEffect(() => {
    if (d3Container.current) {
      // Clear previous chart
      d3.select(d3Container.current).selectAll('*').remove();

      const data = [
        { axis: "Activity", value: stats.activeSessions ? (stats.activeSessions / (stats.totalEmployees || 1)) : 0.5 },
        { axis: "Tasks", value: stats.pendingTasks ? (1 - Math.min(stats.pendingTasks / 50, 1)) : 0.8 },
        { axis: "Meetings", value: stats.upcomingMeetings ? Math.min(stats.upcomingMeetings / 10, 1) : 0.3 },
        { axis: "Events", value: stats.todayEvents ? Math.min(stats.todayEvents / 5, 1) : 0.4 },
        { axis: "Revenue", value: stats.totalFines > 0 ? 0.6 : 0.2 },
        { axis: "Speed", value: 0.75 }
      ];

      const margin = { top: 40, right: 40, bottom: 40, left: 40 };
      const width = 300 - margin.left - margin.right;
      const height = 300 - margin.top - margin.bottom;
      const radius = Math.min(width / 2, height / 2);

      const svg = d3.select(d3Container.current)
        .append("svg")
        .attr("width", width + margin.left + margin.right)
        .attr("height", height + margin.top + margin.bottom)
        .append("g")
        .attr("transform", `translate(${(width / 2) + margin.left}, ${(height / 2) + margin.top})`);

      // Radial Scale
      const rScale = d3.scaleLinear()
        .domain([0, 1])
        .range([0, radius]);

      // Angle Scale (D3 Radar)
      const angleStep = (Math.PI * 2) / data.length;

      // Draw circular grid levels
      const levels = 5;
      for (let j = 0; j < levels; j++) {
        const levelRadius = radius * ((j + 1) / levels);
        svg.append("circle")
          .attr("cx", 0)
          .attr("cy", 0)
          .attr("r", levelRadius)
          .style("fill", "none")
          .style("stroke", "#DAF4E9")
          .style("stroke-opacity", "0.08")
          .style("stroke-width", "1px");
      }

      // Draw axis lines and labels
      const axis = svg.selectAll(".axis")
        .data(data)
        .enter()
        .append("g")
        .attr("class", "axis");

      axis.append("line")
        .attr("x1", 0)
        .attr("y1", 0)
        .attr("x2", (d, i) => rScale(1) * Math.cos(angleStep * i - Math.PI / 2))
        .attr("y2", (d, i) => rScale(1) * Math.sin(angleStep * i - Math.PI / 2))
        .style("stroke", "#DAF4E9")
        .style("stroke-opacity", "0.1")
        .style("stroke-width", "1px");

      axis.append("text")
        .attr("class", "legend")
        .style("font-size", "10px")
        .style("font-family", "Poppins")
        .style("font-weight", "700")
        .attr("text-anchor", "middle")
        .attr("dy", "0.35em")
        .attr("x", (d, i) => rScale(1.2) * Math.cos(angleStep * i - Math.PI / 2))
        .attr("y", (d, i) => rScale(1.2) * Math.sin(angleStep * i - Math.PI / 2))
        .text(d => d.axis)
        .style("fill", "#DAF4E9")
        .style("opacity", 0.6);

      // Radial line generator
      const radarLine = d3.lineRadial()
        .radius(d => rScale(d.value))
        .angle((d, i) => i * angleStep)
        .curve(d3.curveLinearClosed);

      // Draw the Radar area
      svg.append("path")
        .datum(data)
        .attr("d", radarLine)
        .style("fill", "#17493E")
        .style("fill-opacity", 0.3)
        .style("stroke", "#DAF4E9")
        .style("stroke-width", "2px")
        .style("filter", "drop-shadow(0 0 8px rgba(218, 244, 233, 0.4))");

      // Points
      svg.selectAll(".radarCircle")
        .data(data)
        .enter()
        .append("circle")
        .attr("class", "radarCircle")
        .attr("r", 4)
        .attr("cx", (d, i) => rScale(d.value) * Math.cos(angleStep * i - Math.PI / 2))
        .attr("cy", (d, i) => rScale(d.value) * Math.sin(angleStep * i - Math.PI / 2))
        .style("fill", "#DAF4E9")
        .style("fill-opacity", 0.8)
        .style("stroke", "#17493E")
        .style("stroke-width", "2px");
    }
  }, [stats]);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, delay: 0.3 }}
      className="bg-[#0F1715]/40 backdrop-blur-2xl rounded-3xl border border-[#DAF4E9]/10 p-7 shadow-2xl overflow-hidden hover:border-[#DAF4E9]/20 transition-all flex flex-col items-center"
    >
      <div className="flex items-center justify-between mb-2 w-full">
        <h3 className="text-[#DAF4E9] text-xl font-bold tracking-tight">{title}</h3>
      </div>
      <div ref={d3Container} className="flex justify-center items-center" />
    </motion.div>
  );
};
