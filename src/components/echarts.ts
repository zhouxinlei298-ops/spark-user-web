/**
 * echarts 按需模块注册。
 *
 * 从组件注册入口拆出来：这是图表库的副作用初始化，与「注册哪些组件」无关。
 */
import { use } from 'echarts/core';
import { CanvasRenderer } from 'echarts/renderers';
import { BarChart, LineChart, PieChart, RadarChart } from 'echarts/charts';
import { GridComponent, TooltipComponent, LegendComponent, DataZoomComponent, GraphicComponent } from 'echarts/components';

let registered = false;

/** 启用 SpChart 需要的 echarts 模块（幂等） */
export function registerEchartsModules(): void {
  if (registered) return;
  registered = true;
  use([
    CanvasRenderer,
    BarChart,
    LineChart,
    PieChart,
    RadarChart,
    GridComponent,
    TooltipComponent,
    LegendComponent,
    DataZoomComponent,
    GraphicComponent,
  ]);
}
