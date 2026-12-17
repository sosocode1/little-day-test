// LITTLE DAY 지역 개방 스위치
// 추후 'forest', 'moonlight_island', 'old_mansion' 등을 추가하면 해당 지역이 다시 열립니다.
export const OPEN_AREAS = ['village'];

export function isAreaOpen(areaId) {
  // 마을 안 실내(내 집, 잡화점)는 항상 들어갈 수 있음
  if (areaId === 'cottage' || areaId === 'general_store') return true;
  return OPEN_AREAS.includes(areaId);
}
