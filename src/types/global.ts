export interface GetParams {
  body: null;
  type: string;
  url: string;
}

export interface PageParam {
  current: number;
  size: number;
}

export interface PageRecord<T = unknown> {
  current: string;
  pages: string;
  records: T[];
  size: string;
  total: string;
}

export interface GeneralChart {
  xAxis: string[];
  data: Array<{ name: string; value: number[] }>;
}
