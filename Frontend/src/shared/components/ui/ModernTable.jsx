import React from 'react';
import { Table } from 'antd';
import './ModernTable.css';

export const ModernTable = ({ 
  columns, 
  dataSource, 
  loading, 
  pagination = true,
  ...props 
}) => {
  const defaultPagination = pagination ? {
    pageSize: 10,
    showSizeChanger: true,
    showTotal: (total, range) => (
      <span className="text-gray-400 text-sm font-[poppins]">
        Showing {range[0]}-{range[1]} of {total} items
      </span>
    ),
    className: "modern-pagination"
  } : false;

  return (
    <Table
      columns={columns}
      dataSource={dataSource}
      loading={loading}
      pagination={defaultPagination}
      className="modern-table"
      rowClassName={(record, index) => 
        `modern-table-row ${index % 2 === 0 ? 'even' : 'odd'}`
      }
      {...props}
    />
  );
};
