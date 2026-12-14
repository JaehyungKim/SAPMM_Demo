/**
 * SAP Fiori launchpad (spaces, overview page, My Home) and SAP Easy Access, for every scenario.
 * Each scenario passes its spaces → sections → tiles and its menu tree.
 */
import { ReactNode, useState } from 'react';
import { Icon } from '@ui5/webcomponents-react';
import type { StepProps } from '../../steps/types';
import { useScenarioNav } from '../../scenarioContext';
import { FioriShell, showToast } from '../../components/fiori/Fiori';
import { GBtn, GTreeRow, GuiWindow } from '../../components/gui/Gui';
import { G } from '../../components/gui/icons';

export interface Tile {
  title: string; sub: string; icon: string; to?: string; onClick?: () => void; kpi?: string | number; unit?: string; kpiState?: 'neg' | 'crit' | 'pos'; foot?: string;
  /** Insight tile (double width) with three comparison bars and a refresh time. */
  bars?: { label: string; value: string; pct: number }[];
  /** KPI tile that shows its refresh time. */ now?: boolean;
}
export type Spaces = Record<string, { section: string; tiles: Tile[] }[]>;

/** Spaces the real launchpad shows next to the ones this demo uses. */
const MORE_SPACES = ['비즈니스 프로세스 관리', 'UX Tools', '소싱 및 계약', '생산 계획', '출하', '재고 처리', '재고 관리', '영업 관리', '내부 판매', '청구', '유지보수 감독', '채무 - 조달', '채권', '재고 회계', '총계정원장'];
/** Spaces with several pages show an arrow that lists them. */
const PAGED = ['구매', '소싱 및 계약', '생산 계획', '영업 관리', '내부 판매', '청구', '유지보수 감독', '채무 - 조달', '채권', '총계정원장'];
/** Page "구매 요청 처리" of space 구매, as delivered; its tiles open the app when the scenario has it. */
const PR_PAGE = '구매 요청 처리';
const prPage = (spaces: Spaces): { section: string; tiles: Tile[] }[] => {
  const all = Object.values(spaces).flatMap((x) => x.flatMap((y) => y.tiles));
  const t = (title: string, sub: string, icon: string, app = title): Tile => { const hit = all.find((x) => x.title === app); return { title, sub, icon, to: hit?.to, onClick: hit?.onClick }; };
  const bars = (...l: string[]) => l.map((label) => ({ label, value: label.includes('%') ? '0%' : '0', pct: 0 }));
  return [
    { section: '요청', tiles: [t('구매 요청 처리', "이전 명칭 '구매 요청 관리'", 'cart'), t('구매 요청 관리', '프로페셔널', 'cart', '구매 요청 관리 - 프로페셔널'), t('구매 요청 품목 모니터', '', ''), t('구매 요청 일괄 변경', '', '')] },
    { section: '인사이트', tiles: [
      { title: '구매 요청 품목 변경', sub: '총 품목 변경 수', icon: '', kpi: 3, kpiState: 'pos', now: true },
      { title: '구매 요청 비터치율', sub: 'PR 품목 자동 처리됨', icon: '', kpi: '33.4', unit: '%', bars: bars('높은 터치(%)', '낮은 터치(%)') },
      { title: '구매 요청 평균 승인 시간', sub: '가변 워크플로우', icon: '', kpi: '0.01', kpiState: 'pos', bars: bars('중간 비용 일수', '고비용 일수', '매우 높은 비용 일수') },
      { title: '구매 요청-오더 주기 시간', sub: '릴리스 전략', icon: '', kpi: 0, kpiState: 'pos', bars: bars('중간 비용 일수', '고비용 일수') },
      { title: '구매 요청 품목 유형', sub: '유형별 품목 수', icon: '', kpi: 355, kpiState: 'neg', now: true },
    ] },
  ];
};
const PAGE_COLORS = ['#0050d0', '#dc146b', '#b84c00', '#6c0098', '#a0210f', '#0c7a85', '#1d7a13'];

function useOpen() {
  const { go } = useScenarioNav();
  return (t: Tile) => (t.onClick ? t.onClick() : t.to ? go(t.to) : showToast(`'${t.title}' 앱은 이번 데모 범위에 포함되지 않습니다`));
}

function TileCard({ t }: { t: Tile }) {
  const open = useOpen();
  const value = t.kpi !== undefined && <span className={`lp-tile-kpi ${t.kpiState ?? ''}`}>{t.kpi}{t.unit && <small>{t.unit}</small>}</span>;
  if (t.bars) {
    return (
      <button className="lp-tile wide" onClick={() => open(t)}>
        <span className="lp-head"><div className="lp-tile-title">{t.title}</div><div className="lp-tile-sub">{t.sub}</div></span>
        <span className="lp-left"><div className="lp-tile-bottom">{value}</div><div className="lp-tile-foot time"><Icon name="refresh" /> 지금</div></span>
        <span className="lp-bars">{t.bars.map((b) => <span key={b.label}><div><span>{b.label}</span><span>{b.value}</span></div><i><b style={{ width: `${b.pct}%` }} /></i></span>)}</span>
      </button>
    );
  }
  return (
    <button className="lp-tile" onClick={() => open(t)}>
      <div className="lp-tile-title">{t.title}</div>
      <div className="lp-tile-sub">{t.sub}</div>
      <div className="lp-tile-bottom">{t.icon && <Icon name={t.icon} className="lp-tile-icon" />}{value}</div>
      {t.now ? <div className="lp-tile-foot time"><Icon name="refresh" /> 지금</div> : <div className="lp-tile-foot">{t.foot}</div>}
    </button>
  );
}

function MyHome({ spaces, onSpace }: { spaces: Spaces; onSpace: (k: string) => void }) {
  const open = useOpen();
  const [tab, setTab] = useState('즐겨찾기');
  const apps = Object.values(spaces).flatMap((secs) => secs.flatMap((s) => s.tiles)).filter((t) => t.to || t.onClick);
  const todo = apps.filter((t) => t.icon === 'inbox' && Number(t.kpi) > 0);
  const count = todo.reduce((a, t) => a + Number(t.kpi), 0);
  const H = ({ children }: { children: ReactNode }) => <h2 className="light">{children}<Icon name="slim-arrow-down" /></h2>;
  return (
    <div className="lp-page">
      <div className="lp-section">
        <H>To-Do ({count})</H>
        <div className="lp-todo">{count ? todo.map((t) => <button key={t.title} onClick={() => open(t)}><Icon name="inbox" /><b>{t.title}</b> 처리할 작업 {t.kpi}건</button>) : <>모든 <b>To-Do</b>를 완료했습니다.</>}</div>
      </div>
      <div className="lp-section">
        <H>페이지</H>
        <div className="lp-pages">
          {Object.keys(spaces).map((k, i) => <button key={k} style={{ background: PAGE_COLORS[i % PAGE_COLORS.length] }} onClick={() => onSpace(k)}><Icon name="document" /><span>개요</span><span style={{ fontWeight: 400 }}>{k}</span></button>)}
        </div>
      </div>
      <div className="lp-section">
        <H>앱</H>
        <div className="lp-apps-tabs">{['즐겨찾기', '가장 많이 사용', '최근 사용', '추천'].map((t) => <button key={t} className={t === tab ? 'active' : ''} onClick={() => setTab(t)}>{t}</button>)}</div>
        <div className="lp-apps">
          {(tab === '즐겨찾기' ? apps : apps.slice(0, 4)).map((t) => <button key={t.title} onClick={() => open(t)}><span><Icon name={t.icon} /></span><span><b>{t.title}</b>{t.sub}</span></button>)}
        </div>
      </div>
    </div>
  );
}

export function LaunchpadFiori({ step, spaces }: StepProps & { spaces: Spaces }) {
  const keys = Object.keys(spaces);
  const [space, setSpace] = useState(keys[0]);
  const [page, setPage] = useState('개요');
  const [menu, setMenu] = useState<{ k: string; x: number } | null>(null);
  const show = (k: string, p = '개요') => { setSpace(k); setPage(p); setMenu(null); };
  const out = (k: string) => { setMenu(null); showToast(`'${k}' 스페이스는 이번 데모 범위에 포함되지 않습니다`); };
  const others = MORE_SPACES.filter((k) => !keys.includes(k));
  const pagesOf = (k: string) => (k === '구매' ? ['개요', PR_PAGE] : ['개요']);
  const toggle = (k: string, el: HTMLElement) => setMenu(menu?.k === k ? null : { k, x: el.getBoundingClientRect().left - el.closest('nav')!.getBoundingClientRect().left });
  const tab = (k: string, go: () => void) => (
    <span key={k} className={`lp-space ${k === space ? 'active' : ''}`}>
      <button onClick={go}>{k}</button>
      {PAGED.includes(k) && <button className="lp-caret" aria-label={`${k} 페이지`} onClick={(e) => (keys.includes(k) ? toggle(k, e.currentTarget.parentElement!) : out(k))}><Icon name="slim-arrow-down" className="f-caret" /></button>}
    </span>
  );
  const sections = page === PR_PAGE ? prPage(spaces) : spaces[space];
  return (
    <FioriShell title="홈" role={step.role} home>
      <nav className="lp-spaces" onMouseLeave={() => setMenu(null)}>
        <span className={`lp-space lp-home ${space === '' ? 'active' : ''}`}><button onClick={() => show('')}>My Home</button></span>
        <div className="lp-tabs">{keys.map((k) => tab(k, () => show(k)))}{others.map((k) => tab(k, () => out(k)))}</div>
        <button className="lp-more" onClick={(e) => toggle('', e.currentTarget)}>더 보기 <Icon name="slim-arrow-down" className="f-caret" /></button>
        {menu && (
          <div className="f-combo-list" style={menu.k ? { left: menu.x } : { right: 32, left: 'auto' }}>
            {menu.k ? pagesOf(menu.k).map((p) => <button key={p} className={space === menu.k && page === p ? 'on' : ''} onClick={() => show(menu.k, p)}>{p}</button>) : others.slice(-9).map((k) => <button key={k} onClick={() => out(k)}>{k}</button>)}
          </div>
        )}
      </nav>
      {space === '' ? <MyHome spaces={spaces} onSpace={(k) => show(k)} /> : (
        <div className="lp-page">
          <h1>{page}</h1>
          {sections.map((sec) => (
            <div key={sec.section} className="lp-section">
              <h2>{sec.section}</h2>
              <div className="lp-tiles">{sec.tiles.map((t) => <TileCard key={t.title} t={t} />)}</div>
            </div>
          ))}
        </div>
      )}
    </FioriShell>
  );
}

/* ---------------------------------------------------------------- SAP Easy Access */
export interface MenuNode { id: string; label: string; tcode?: string; to?: string; children?: MenuNode[] }

const F = (label: string, ...children: (MenuNode | string)[]): MenuNode => ({ id: label, label, children: children.map((c) => (typeof c === 'string' ? { id: c, label: c, children: [] } : c)) });
/** Folders of the real SAP menu (S/4HANA, Korean logon). Transactions of the scenario are filed into it. */
const SAP_MENU = (): MenuNode => F('SAP 메뉴',
  'Agricultural Contract Management', 'Multi-Bank Connectivity 커넥터', '오피스', '어플리케이션 전반 컴포넌트', '감사 관리', 'Business Partner Screening', 'Business Integrity Screening', '세법 준수',
  F('물류', '설비 및 도구 관리',
    F('자재 관리',
      F('구매', F('구매 오더', '리스트 조회', '리포팅', '후속 기능'), '구매 요청', F('개괄 계약', '일정 계약'), 'RFQ/견적', F('마스터 데이터', '구매 정보 레코드', '소스 리스트', '쿼터 배정', '공급업체 평가'), '환경'),
      '재고 관리', '물류 송장 검증', '재고 실사', '평가', '자재 소요량 계획(MRP)', '반환용 포장재 물류', '서비스 입력 시트', '서비스 마스터', '자재 마스터', '공공 부문 조달(NextGen)', 'NF 금속 처리'),
    '지배 구조, 리스크 및 법규 준수', '판매 관리', '물류 실행', 'SCM Extended Warehouse Management', '운송 관리', '생산', '생산 - 프로세스', '고급 계획', '설비 관리', '고객 서비스', '품질 관리', '물류 관리', '프로젝트 시스템', '글로벌 무역 관리', '정산 관리', '중앙 기능'),
  '회계', '인사 관리', '정보 시스템', '서비스');
/** Folder of a transaction in that menu (first match wins). */
const FOLDER: [RegExp, string][] = [
  [/^SBWP|^SO/, '오피스'], [/^ME2[123]N|^MEMASSPO/, '구매 오더'], [/^ME5/, '구매 요청'], [/^ME80/, '리포팅'], [/^ME3[13]L|^ME38|^ME8/, '일정 계약'], [/^ME3|^MEMASSC/, '개괄 계약'], [/^ME4/, 'RFQ/견적'],
  [/^ME1/, '구매 정보 레코드'], [/^ME0/, '소스 리스트'], [/^MEQ/, '쿼터 배정'], [/^ME6/, '공급업체 평가'], [/^ME9/, '구매 오더'], [/^ME2|^MELB|^MC/, '리스트 조회'],
  [/^ML8/, '서비스 입력 시트'], [/^AC/, '서비스 마스터'], [/^MI[0-9]/, '재고 실사'], [/^MIRO|^MIR|^MR/, '물류 송장 검증'], [/^MD/, '자재 소요량 계획(MRP)'], [/^MM0/, '자재 마스터'], [/^VL|^LT/, '물류 실행'], [/^V/, '판매 관리'], [/^F|^S_A/, '회계'], [/./, '재고 관리'],
];
function fileInto(root: MenuNode, leaves: MenuNode[]) {
  const open = new Set<string>();
  for (const leaf of leaves) {
    const name = FOLDER.find(([re]) => re.test(leaf.tcode ?? ''))![1];
    const path = (n: MenuNode): MenuNode[] | null => {
      if (n.label === name) return [n];
      for (const c of n.children ?? []) { const p = path(c); if (p) return [n, ...p]; }
      return null;
    };
    const p = path(root)!;
    p.forEach((n) => open.add(n.id));
    const kids = p[p.length - 1].children!;
    const at = kids.findIndex((k) => k.children); // transactions stand before sub-folders
    if (!kids.some((k) => k.tcode === leaf.tcode && k.label === leaf.label)) kids.splice(at < 0 ? kids.length : at, 0, leaf);
  }
  return open;
}
const leavesOf = (ns: MenuNode[]): MenuNode[] => ns.flatMap((n) => (n.children ? leavesOf(n.children) : [n]));

function TreeNode({ n, depth, open, toggle, sel, setSel }: { n: MenuNode; depth: number; open: Set<string>; toggle: (id: string) => void; sel: string; setSel: (id: string) => void }) {
  const { go } = useScenarioNav();
  const leaf = !n.children;
  const isOpen = open.has(n.id);
  return (
    <>
      <GTreeRow depth={depth} exp={leaf || n.id === 'fav' ? undefined : isOpen ? 'open' : 'closed'} icon={leaf ? G.box : isOpen ? G.folderOpen : G.folder} selected={sel === n.id} open={isOpen}
        onClick={() => { setSel(n.id); if (!leaf) toggle(n.id); }} onDoubleClick={() => n.to && go(n.to)} title={leaf ? '두 번 클릭하여 실행' : undefined}>
        {n.tcode ? `${n.tcode} - ${n.label}` : n.label}
      </GTreeRow>
      {isOpen && !!n.children?.length && <div className="g-tree-kids">{n.children.map((c) => <TreeNode key={c.id} n={c} depth={depth + 1} open={open} toggle={toggle} sel={sel} setSel={setSel} />)}</div>}
    </>
  );
}

export function LaunchpadGui({ step, tree, hint }: StepProps & { tree: MenuNode[]; hint: ReactNode }) {
  const [menu] = useState(() => { const root = SAP_MENU(); const open = fileInto(root, leavesOf(tree)); return { root, open }; });
  const [open, setOpen] = useState(menu.open);
  const [sel, setSel] = useState('SAP 메뉴');
  const toggle = (id: string) => setOpen((o) => { const n = new Set(o); n.has(id) ? n.delete(id) : n.add(id); return n; });
  return (
    <GuiWindow title="SAP Easy Access" tcode={step.tcode} role={step.role}
      appToolbar={<>
        <GBtn icon={G.settings} title="사용자 메뉴" /><GBtn icon={G.sysmenu} title="SAP 메뉴" onClick={() => setOpen(menu.open)} /><span className="g-sep" />
        <GBtn icon={G.inbox} title="SAP 비즈니스 워크플레이스" /><span className="g-sep" />
        <GBtn icon={G.star} title="즐겨찾기에 추가" /><GBtn icon={G.trash} title="즐겨찾기 삭제" disabled /><GBtn icon={G.change} title="즐겨찾기 변경" disabled />
      </>}>
      <div className="g-easy">
        <div className="g-tree">{[{ id: 'fav', label: '즐겨찾기', children: [] }, menu.root].map((n) => <TreeNode key={n.id} n={n} depth={0} open={open} toggle={toggle} sel={sel} setSel={setSel} />)}</div>
        <div className="g-easy-side"><p>{hint}</p></div>
      </div>
    </GuiWindow>
  );
}
