/**
 * 危险确认按钮用「实底 danger」：antdv-next 的 legacy `type=danger` 会被解析成 outlined（红边红字），
 * 设计站 #overlay-feedback 的危险 Popconfirm 是实底 danger（白字）。color+variant 同时给出才走新语义。
 */
export const DANGER_OK_BUTTON_PROPS = { color: 'danger', variant: 'solid' } as const;
