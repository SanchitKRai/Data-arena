import React, { useState, useMemo } from 'react';
import Papa from 'papaparse';
import { Dataset, DatasetColumn } from '../types';
import { BUILT_IN_DATASETS } from '../data/sampleDatasets';
import { executeSqlOnDataset, SqlExecutionResult } from '../services/codeRunner';
import { Database, Upload, Play, ChevronLeft, ChevronRight, Search } from 'lucide-react';

interface DatasetViewerProps {
  currentDatasetId?: string;
  onSelectDataset?: (dataset: Dataset) => void;
  allowSqlRunner?: boolean;
}

export const DatasetViewer: React.FC<DatasetViewerProps> = ({
  currentDatasetId = 'healthcare-patients',
  onSelectDataset,
  allowSqlRunner = true
}) => {
  const [datasets, setDatasets] = useState<Dataset[]>(BUILT_IN_DATASETS);
  const [selectedId, setSelectedId] = useState<string>(currentDatasetId);
  const [page, setPage] = useState<number>(0);
  const [pageSize] = useState<number>(8);
  const [searchTerm, setSearchTerm] = useState<string>('');

  const activeDataset = useMemo(() => {
    return datasets.find(d => d.id === selectedId) || datasets[0];
  }, [datasets, selectedId]);

  const [sqlQuery, setSqlQuery] = useState<string>(
    'SELECT * FROM dataset LIMIT 10'
  );
  const [sqlResult, setSqlResult] = useState<SqlExecutionResult | null>(null);
  const [isExecutingSql, setIsExecutingSql] = useState<boolean>(false);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    Papa.parse(file, {
      header: true,
      dynamicTyping: true,
      skipEmptyLines: true,
      complete: (results) => {
        if (!results.data || results.data.length === 0) return;

        const rawData = results.data as Record<string, any>[];
        const rawKeys = Object.keys(rawData[0] || {});

        const columns: DatasetColumn[] = rawKeys.map(key => {
          let nullCount = 0;
          const sampleValues: any[] = [];
          for (const row of rawData) {
            const val = row[key];
            if (val === null || val === undefined || val === '') {
              nullCount++;
            } else if (sampleValues.length < 3) {
              sampleValues.push(val);
            }
          }
          const firstVal = sampleValues[0];
          const type = typeof firstVal === 'number' ? 'number' : typeof firstVal === 'boolean' ? 'boolean' : 'string';
          return {
            name: key,
            type,
            nullCount,
            sampleValues
          };
        });

        const newDataset: Dataset = {
          id: 'custom-' + Date.now(),
          name: file.name.replace('.csv', '') + ' (Uploaded CSV)',
          description: `User uploaded CSV dataset containing ${rawData.length} rows and ${columns.length} columns.`,
          recordCount: rawData.length,
          category: 'Custom',
          columns,
          data: rawData
        };

        setDatasets(prev => [newDataset, ...prev]);
        setSelectedId(newDataset.id);
        if (onSelectDataset) onSelectDataset(newDataset);
      },
      error: (err) => {
        console.error('CSV parse error', err);
        alert('Failed to parse CSV file: ' + err.message);
      }
    });
  };

  const handleRunSql = () => {
    setIsExecutingSql(true);
    setTimeout(() => {
      const res = executeSqlOnDataset(sqlQuery, activeDataset.data, 'dataset');
      setSqlResult(res);
      setIsExecutingSql(false);
    }, 40);
  };

  const filteredData = useMemo(() => {
    if (!searchTerm) return activeDataset.data;
    const term = searchTerm.toLowerCase();
    return activeDataset.data.filter(row =>
      Object.values(row).some(v => String(v).toLowerCase().includes(term))
    );
  }, [activeDataset, searchTerm]);

  const totalPages = Math.ceil(filteredData.length / pageSize);
  const pagedRows = filteredData.slice(page * pageSize, (page + 1) * pageSize);

  return (
    <div className="rounded-xl border border-[#e4e4e1] bg-white overflow-hidden shadow-sm">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 border-b border-[#e4e4e1] bg-[#f8f8f6]">
        <div className="flex items-center space-x-2.5">
          <Database className="w-4 h-4 text-[#327567]" />
          <div>
            <select
              value={selectedId}
              onChange={(e) => {
                setSelectedId(e.target.value);
                setPage(0);
                setSqlResult(null);
                const ds = datasets.find(d => d.id === e.target.value);
                if (ds && onSelectDataset) onSelectDataset(ds);
              }}
              className="bg-white border border-[#e4e4e1] text-[#242434] font-mono text-xs rounded-md px-2.5 py-1.5 focus:outline-none focus:border-[#5546d9] cursor-pointer"
            >
              {datasets.map(d => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.recordCount} rows)
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Upload Custom CSV Button */}
        <label className="flex items-center space-x-1.5 px-3 py-1.5 rounded-md bg-white hover:bg-[#f6f6f4] border border-[#e4e4e1] text-xs font-mono text-[#242434] cursor-pointer transition-colors shadow-2xs">
          <Upload className="w-3.5 h-3.5 text-[#6c6c7a]" />
          <span>Upload CSV</span>
          <input
            type="file"
            accept=".csv"
            onChange={handleFileUpload}
            className="hidden"
          />
        </label>
      </div>

      {/* Dataset Schema / Metadata Summary */}
      <div className="p-3 border-b border-[#e4e4e1] bg-white">
        <div className="flex flex-wrap gap-1.5 text-xs font-mono">
          <span className="text-[#6c6c7a] self-center text-[11px] mr-1 font-medium">Schema:</span>
          {activeDataset.columns.map(col => (
            <div
              key={col.name}
              className="flex items-center space-x-1 px-2 py-0.5 rounded bg-[#f8f8f6] border border-[#e4e4e1] text-[#242434] text-[11px]"
            >
              <span className="font-medium">{col.name}</span>
              <span className="text-[10px] text-[#6c6c7a] uppercase">
                {col.type}
              </span>
              {col.nullCount > 0 && (
                <span className="text-[10px] text-amber-700">
                  ({col.nullCount} null)
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Table search & pagination header */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-3 py-2 bg-[#fafaf8] border-b border-[#e4e4e1] text-xs text-[#6c6c7a] font-mono">
        <div className="flex items-center space-x-2">
          <Search className="w-3.5 h-3.5 text-[#6c6c7a]" />
          <input
            type="text"
            placeholder="Search rows..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setPage(0);
            }}
            className="bg-transparent border-none text-[#242434] text-xs focus:outline-none placeholder-[#92929e] w-36 font-mono"
          />
        </div>

        <div className="flex items-center space-x-3 text-[11px]">
          <span>
            {filteredData.length === 0 ? 0 : page * pageSize + 1}-
            {Math.min((page + 1) * pageSize, filteredData.length)} of {filteredData.length}
          </span>
          <div className="flex items-center space-x-1">
            <button
              onClick={() => setPage(p => Math.max(0, p - 1))}
              disabled={page === 0}
              className="p-1 rounded bg-white border border-[#e4e4e1] text-[#6c6c7a] disabled:opacity-30 hover:bg-[#f6f6f4] cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
              disabled={page >= totalPages - 1}
              className="p-1 rounded bg-white border border-[#e4e4e1] text-[#6c6c7a] disabled:opacity-30 hover:bg-[#f6f6f4] cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Tabular Data Grid */}
      <div className="overflow-x-auto max-h-56 overflow-y-auto">
        <table className="w-full text-left text-xs border-collapse font-mono">
          <thead>
            <tr className="bg-[#f8f8f6] border-b border-[#e4e4e1] sticky top-0 z-10 text-[#6c6c7a] text-[11px]">
              <th className="py-2 px-3 text-[#6c6c7a] w-10">#</th>
              {activeDataset.columns.map(col => (
                <th key={col.name} className="py-2 px-3 text-[#242434] font-semibold">
                  {col.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e4e4e1] text-[11px]">
            {pagedRows.map((row, idx) => (
              <tr key={idx} className="hover:bg-[#fafaf8] transition-colors">
                <td className="py-1.5 px-3 text-[#6c6c7a]">
                  {page * pageSize + idx + 1}
                </td>
                {activeDataset.columns.map(col => {
                  const val = row[col.name];
                  const isNull = val === null || val === undefined;
                  return (
                    <td key={col.name} className="py-1.5 px-3 text-[#242434] whitespace-nowrap">
                      {isNull ? (
                        <span className="text-[#92929e] italic">null</span>
                      ) : typeof val === 'boolean' ? (
                        <span className={val ? 'text-emerald-700 font-medium' : 'text-slate-600'}>
                          {String(val)}
                        </span>
                      ) : (
                        String(val)
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
            {pagedRows.length === 0 && (
              <tr>
                <td colSpan={activeDataset.columns.length + 1} className="py-5 text-center text-[#6c6c7a] italic">
                  No records match search.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* SQL Runner Section */}
      {allowSqlRunner && (
        <div className="border-t border-[#e4e4e1] p-3.5 bg-[#f8f8f6]">
          <div className="flex items-center justify-between gap-3 mb-2 font-mono text-xs">
            <span className="text-[11px] text-[#6c6c7a]">
              SQL Sandbox (Table: <code className="text-[#242434] font-semibold">dataset</code>)
            </span>

            <button
              onClick={handleRunSql}
              disabled={isExecutingSql}
              className="flex items-center space-x-1.5 px-3 py-1 rounded bg-[#5546d9] hover:bg-[#483bc2] text-white font-medium text-xs transition-colors cursor-pointer disabled:opacity-50 shadow-sm"
            >
              <Play className="w-3 h-3 fill-current" />
              <span>{isExecutingSql ? 'Running...' : 'Run Query'}</span>
            </button>
          </div>

          <textarea
            value={sqlQuery}
            onChange={(e) => setSqlQuery(e.target.value)}
            rows={2}
            className="w-full bg-white border border-[#e4e4e1] rounded-md p-2 text-xs font-mono text-[#242434] focus:outline-none focus:border-[#5546d9] resize-y"
          />

          {/* SQL Output Table */}
          {sqlResult && (
            <div className="mt-2.5 p-2.5 rounded-lg bg-white border border-[#e4e4e1] font-mono text-xs shadow-2xs">
              <div className="flex items-center justify-between text-[#6c6c7a] pb-1.5 border-b border-[#e4e4e1] text-[10px]">
                <span>
                  {sqlResult.success ? (
                    <span className="text-emerald-700 font-semibold">{sqlResult.rowCount} rows ({sqlResult.executionTimeMs}ms)</span>
                  ) : (
                    <span className="text-rose-600 font-semibold">SQL Error</span>
                  )}
                </span>
              </div>

              {sqlResult.error ? (
                <div className="text-rose-600 text-xs p-2 mt-1 rounded bg-rose-50 border border-rose-200">
                  {sqlResult.error}
                </div>
              ) : sqlResult.data.length > 0 ? (
                <div className="overflow-x-auto max-h-40 overflow-y-auto mt-1">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="text-[#6c6c7a] text-[10px] border-b border-[#e4e4e1] bg-[#f8f8f6]">
                        {sqlResult.columns.map(c => (
                          <th key={c} className="py-1 px-2 text-[#242434] font-medium">
                            {c}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e4e4e1] text-[11px]">
                      {sqlResult.data.slice(0, 50).map((r, i) => (
                        <tr key={i} className="hover:bg-[#fafaf8]">
                          {sqlResult.columns.map(c => (
                            <td key={c} className="py-1 px-2 text-[#242434] whitespace-nowrap">
                              {r[c] !== null && r[c] !== undefined ? String(r[c]) : 'null'}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-[#6c6c7a] text-[11px] pt-1 italic">
                  0 rows returned.
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
