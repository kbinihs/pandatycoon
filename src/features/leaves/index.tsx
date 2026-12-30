// 대나무 잎 개수. 위쪽 표시 하나만 더하는 가장 작은 기능.
import { Icon, registerFeature, useGame } from '../../kit';

function Leaves() { const g = useGame(); return <div class="chip" aria-label={`대나무 잎 ${g.state.leaves}개`}><Icon id="leaf" size={34} /><b key={g.state.leaves}>{g.state.leaves}</b></div>; }
registerFeature({ id: 'leaves', hud: [{ id: 'leaves', order: 20, side: 'right', view: Leaves }] });
