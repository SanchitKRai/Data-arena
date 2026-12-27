import alasql from 'alasql';
export interface SqlExecutionResult {
  success: boolean;
  data: Record<string, any>[];
  columns: string[];
  rowCount: number;
  error?: string;
  executionTimeMs: number;
}

// In-browser SQL Runner using alasql
export function executeSqlOnDataset(sqlQuery: string, dataset: Record<string, any>[], tableName = 'dataset'): SqlExecutionResult {
  const startTime = performance.now();
  try {
    const regex = new RegExp(`\\b${tableName}\\b`, 'gi');
    const parameterizedQuery = sqlQuery.replace(regex, '?');

    const result = alasql(parameterizedQuery, [dataset]);
    const executionTimeMs = Math.round(performance.now() - startTime);

    if (!Array.isArray(result)) {
      return {
        success: true,
        data: [{ result: result }],
        columns: ['result'],
        rowCount: 1,
        executionTimeMs
      };
    }

    const columns = result.length > 0 ? Object.keys(result[0]) : [];

    return {
      success: true,
      data: result,
      columns,
      rowCount: result.length,
      executionTimeMs
    };
  } catch (err: any) {
    const executionTimeMs = Math.round(performance.now() - startTime);
    return {
      success: false,
      data: [],
      columns: [],
      rowCount: 0,
      error: err?.message || 'SQL Execution error',
      executionTimeMs
    };
  }
}


export function matchesRows(actual: SqlExecutionResult, expected: SqlExecutionResult, ordered:boolean) {
  if(!actual.success || !expected.success || !expected.rowCount || actual.rowCount!==expected.rowCount) return false
  const rows = (result:SqlExecutionResult)=>{
    const values = result.data.map(row=>JSON.stringify(Object.values(row)))
    return ordered?values:values.sort()
  }
  const wanted=rows(expected)
  return rows(actual).every((row,i)=>row===wanted[i])
}
