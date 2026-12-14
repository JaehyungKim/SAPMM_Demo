/**
 * Procurement Overview Page (F1990): global filter bar and analytical / list cards.
 * Used from the J45 launchpad ("조달 개요") and by the 1JI scenario, where the supplier filter applies to all cards.
 */
import type { ReactNode } from 'react';
import { Icon } from '@ui5/webcomponents-react';
import { addDays, fmtAmt, fmtDate, fmtQty, todayIso } from '../../format';
import { useOrg } from '../../scenarios/types';
import { FilterBar, FVal, outOfScope, type FilterField } from './Fiori';
import { DonutChart, fmtShort, LineChart, MicroBar, type OvpCard } from './Charts';

const SUP: [string, string][] = [['10300001', 'Domestic 10 Supplier 1'], ['10300002', 'Domestic 10 Supplier 2'], ['10300003', 'Domestic DE Supplier 3']];
const Select = ({ o }: { o: string }) => <select className="f-select" defaultValue={o} aria-label="보기"><option>{o}</option></select>;

function Card({ c }: { c: OvpCard }) {
  return (
    <section className="ovp-card">
      <button className="ovp-head" onClick={c.onClick ?? (() => outOfScope(c.title))}>
        <b>{c.title}</b><Icon name="overflow" /><span>{c.sub}</span><span>{c.count}</span>
      </button>
      {c.view && <div className="ovp-sel">{c.view}</div>}
      {c.rows && <div className="ovp-body">{c.rows.map((r, i) => <div key={i} className="ovp-row">{r.map((x, j) => <span key={j}>{x}</span>)}</div>)}</div>}
      {c.chart && <div className="ovp-body ovp-chart">{c.chart}</div>}
    </section>
  );
}

export function ProcurementOverview({ supplier, filters, strip, onOpen }: {
  /** Global filter: only this supplier's documents stay on the cards. */
  supplier?: string; filters?: FilterField[]; strip?: ReactNode;
  onOpen?: (app: 'po' | 'pr') => void;
}) {
  const c = useOrg();
  const t = todayIso();
  const only = <T extends { s: string }>(rows: T[]) => rows.filter((r) => !supplier || r.s === supplier);
  const name = (s: string) => SUP.find((x) => x[0] === s)![1];
  const q = Math.floor(new Date().getMonth() / 3) + 1, yy = new Date().getFullYear() % 100;
  const quarters = Array.from({ length: 6 }, (_, i) => { const k = yy * 4 + (q - 1) - 5 + i; return `${Math.floor(k / 4)}-Q${(k % 4) + 1}`; });

  const contracts = only([
    { s: '10300001', no: '4600000412', v: 120000, p: 70, d: 37 }, { s: '10300002', no: '4600000377', v: 86000, p: 53, d: 52 }, { s: '10300003', no: '4600000391', v: 45000, p: 38, d: 88 },
  ]);
  const pos = only([
    { s: '10300001', no: '4500000411/00010', d: -6, v: 6000, q: 200 }, { s: '10300002', no: '4500000418/00010', d: -2, v: 1750, q: 50 }, { s: '10300001', no: '4500000402/00020', d: -1, v: 930, q: 31 },
  ]);
  const conf = only([{ s: '10300001', no: '4500000421/00020', d: 3, v: 1480 }, { s: '10300003', no: '4500000427/00010', d: 6, v: 1680 }]);
  const cards: OvpCard[] = [
    { title: '구매 계약 모니터', sub: '소비/효력 종료일/목표금액별로 정렬됨', count: `${contracts.length} / ${contracts.length}`,
      rows: contracts.map((r) => [name(r.s), <b className={r.d < 45 ? 'neg' : 'crit'}>{Math.round(r.d / 7)}주 후</b>, r.no, fmtAmt(r.v, c.currency), <MicroBar pct={r.p} tone={r.p > 60 ? 'warn' : ''} />, <b>{r.p}%</b>]) },
    { title: '구매 요청 품목 모니터', sub: '납품일 및 금액별로 정렬됨', count: '2 / 7', view: <Select o="공급처가 지정되지 않음" />, onClick: onOpen && (() => onOpen('pr')),
      rows: [['Trading Good 0012', <b className="crit">10일 후</b>, '10000371/10', `${fmtQty(60)} PC`], ['Trading Good 0021', <b className="crit">18일 후</b>, '10000374/10', `${fmtQty(25)} PC`]] },
    { title: '구매 오더 품목 모니터', sub: '납품일 및 금액별로 정렬됨', count: `${pos.length} / ${pos.length}`, view: <Select o="기한 초과" />, onClick: onOpen && (() => onOpen('po')),
      rows: pos.map((r) => [r.no, <b className="neg">{-r.d}일 전</b>, name(r.s), fmtAmt(r.v, c.currency), fmtDate(addDays(t, r.d), c.dateFormat), `${r.q} PC`]) },
    { title: '공급업체 성과 모니터링', sub: '분기별 운영 점수', view: <Select o="공급업체 평가 추세" />,
      chart: <LineChart label="운영 점수" data={quarters.map((x, i) => ({ x, v: (supplier ? [90, 91, 89, 92, 93, 93] : [90, 75, 73, 76, 80, 84])[i] }))} /> },
    { title: '구매 지출', sub: `분기별 구매 오더 순액 | ${c.currency}`, view: <Select o="구매 지출 추세" />,
      chart: <LineChart label="PO 순액" fmt={fmtShort} data={quarters.map((x, i) => ({ x, v: [310000, 420000, 285000, 268000, 331000, 402000][i] * (supplier ? 0.32 : 1) }))} /> },
    { title: '계약 외 지출', sub: '총 지출 대비 %', count: '3 / 3', view: <Select o="자재 그룹별" />,
      rows: ([['L001', 8, 102760], ['YBMM01', 5, 64225], ['YBMM00', 3, 38535]] as const).map(([g, p, v]) => [g, <b>{supplier ? Math.ceil(p / 4) : p} %</b>, <MicroBar pct={p * 6} />, fmtAmt(supplier ? v / 4 : v, c.currency)]) },
    { title: 'RFQ 모니터', sub: '견적 기한별로 정렬됨', count: '2 / 6',
      rows: [['7000000142', '발행됨', '외부 가격 요청', <span className="neg">오늘</span>], ['7000000150', '발행됨', 'Raw material RM13', '3일 후']] },
    { title: '공급업체 확인 모니터', sub: '납품일 및 금액별로 정렬됨', count: `${conf.length} / ${conf.length}`, view: <Select o="부족 확인" />,
      rows: conf.map((r) => [r.no, `${r.d}일 후`, name(r.s), fmtAmt(r.v, c.currency)]) },
    { title: '구매 요청 품목 유형', sub: '최근 12개월', chart: <DonutChart data={[{ label: '비수동 품목', v: 334 }, { label: '자유 형식 텍스트 품목', v: 41 }, { label: '자재 항목(GUI)', v: 28 }]} /> },
  ];
  return (
    <>
      <FilterBar fields={filters ?? [
        { label: '조회 통화', value: <FVal v={c.currency} />, required: true }, { label: '공급업체', value: <FVal v={supplier ?? ''} /> }, { label: '자재', value: <FVal v="" /> },
        { label: '자재 그룹', value: <FVal v="" /> }, { label: '구매 그룹', value: <FVal v="" /> }, { label: '구매 조직', value: <FVal v={c.purchasingOrg} /> },
      ]} />
      {strip}
      <div className="ovp">{cards.map((x) => <Card key={x.title} c={x} />)}</div>
    </>
  );
}
