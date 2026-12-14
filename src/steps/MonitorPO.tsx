/** Phase 6 – Monitor Purchase Order Items (F2358 analytical list page / ME2M). BPD 4.1.6 */
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDemo, grQty } from '../store';
import { addDays, fmtAmt, fmtDate, fmtNum, fmtQty, todayIso } from '../format';
import { otherPoItems } from '../demoData';
import { Icon } from '@ui5/webcomponents-react';
import { FBtn, FCombo, FilterBar, FioriShell, FLink, FTable, FVal, NameId, outOfScope, Status } from '../components/fiori/Fiori';
import { ColumnChart } from '../components/fiori/Charts';
import { GBtn, GList, GRange, GuiWindow, type ListLine } from '../components/gui/Gui';
import { G } from '../components/gui/icons';
import { poStatusView } from './PurchaseOrder';
import type { StepProps } from './types';

type Row = { po: string; item: string; supplier: string; supplierName: string; material: string; materialText: string; qty: number; unit: string; price: number; deliveryDate: string; delivered: number; status: string; mine: boolean };
type Health = 'overdue' | 'week' | 'ok' | 'done';

const health = (r: Row): Health => {
  if (r.delivered >= r.qty) return 'done';
  const t = todayIso();
  if (r.deliveryDate < t) return 'overdue';
  if (r.deliveryDate <= addDays(t, 7)) return 'week';
  return 'ok';
};
const HEALTH_TXT: Record<Health, { t: string; s: 'Negative' | 'Critical' | 'Positive' | 'Information' }> = {
  overdue: { t: '기한 초과', s: 'Negative' },
  week: { t: '이번 주 납기', s: 'Critical' },
  ok: { t: '정시', s: 'Positive' },
  done: { t: '완료됨', s: 'Information' },
};
const ALL = '모두';

function useRows(): Row[] {
  const s = useDemo();
  const c = s.config;
  return useMemo(() => {
    const others = otherPoItems(c).map((o) => ({ ...o, mine: false }));
    if (s.poStatus === 'None') return others;
    const mine: Row = {
      po: s.numbers.poNumber, item: '10', supplier: c.supplierNumber, supplierName: c.supplierName, material: c.materialNumber,
      materialText: c.materialDescription, qty: c.quantity, unit: c.unit, price: c.netPrice, deliveryDate: c.deliveryDate,
      delivered: grQty(s), status: poStatusView(s.poStatus).text, mine: true,
    };
    return [mine, ...others];
  }, [s, c]);
}

export function MonitorPOFiori({ step }: StepProps) {
  const s = useDemo();
  const nav = useNavigate();
  const rows = useRows();
  const cur = s.config.currency;
  const df = s.config.dateFormat;
  const [filter, setFilter] = useState(ALL);
  const [view, setView] = useState<'both' | 'chart' | 'table'>('both');
  const shown = filter === ALL ? rows : rows.filter((r) => HEALTH_TXT[health(r)].t === filter);
  const invoiced = (r: Row) => (r.mine ? s.invoice?.qty ?? 0 : 0);
  const chart = [...new Set(shown.map((r) => r.supplierName))].map((label) => {
    const x = shown.filter((r) => r.supplierName === label);
    const sum = (f: (r: Row) => number) => x.reduce((a, r) => a + f(r) * r.price, 0);
    return { label, v: [sum((r) => r.qty), sum((r) => Math.max(0, r.qty - r.delivered)), sum((r) => r.qty - invoiced(r))] };
  });
  const seg = ([['both', 'chart-table-view', '차트 및 테이블'], ['chart', 'vertical-bar-chart', '차트'], ['table', 'table-view', '테이블']] as const)
    .map(([k, i, t]) => <button key={k} className={`f-icon-btn ${view === k ? 'on' : ''}`} title={t} aria-label={t} onClick={() => setView(k)}><Icon name={i} /></button>);
  return (
    <FioriShell title="구매 오더 품목 모니터" role={step.role}>
      <FilterBar search right={<span className="f-seg">{seg}</span>} fields={[
        { label: '조회 통화', value: <FVal v={cur} />, required: true },
        { label: '구매 오더', value: <FVal v="" /> },
        { label: '공급업체', value: <FVal v="" /> },
        { label: '자재', value: <FVal v="" /> },
        { label: '플랜트', value: <FVal v={s.config.plant} /> },
        { label: '다음 일정 라인 일자', value: <FVal v="" icon="appointment-2" /> },
        { label: '다음 납품 상태', value: <FCombo label="다음 납품 상태" value={filter} options={[ALL, '기한 초과', '이번 주 납기', '정시']} onChange={setFilter} /> },
        { label: '오더일', value: <FVal v="오늘 -365 / +0일" icon="appointment-2" /> },
        { label: '완전 납품 및 청구됨', value: <FVal v="아니오" icon="slim-arrow-down" /> },
      ]} />
      <div className="f-page-body">
        {view !== 'table' && (
          <div className="chart-card">
            <div className="chart-head">
              <span>구매 오더 품목</span><span className="f-shell-spacer" />
              <FBtn trans>세부사항</FBtn><FBtn trans>보기</FBtn>
              {[['legend', '범례'], ['zoom-in', '확대'], ['zoom-out', '축소'], ['action-settings', '설정'], ['full-screen', '전체 화면']].map(([i, t]) => <button key={i} className="f-icon-btn" title={t} aria-label={t} onClick={() => outOfScope(t)}><Icon name={i} /></button>)}
            </div>
            <ColumnChart data={chart} series={['순 오더 금액', '납품 대상 금액', '청구 대상 금액']} unit={cur} axis="공급업체" />
          </div>
        )}
        {view !== 'chart' && (
          <FTable
            title="구매 오더 품목" count={shown.length} rows={shown} rowKey={(r) => r.po + r.item} nav minRows={6} toolbar={<FBtn trans disabled>납품일 예상</FBtn>}
            onRowClick={(r) => (r.mine ? nav('/step/preview-po') : outOfScope(`구매 오더 ${r.po}`))}
            columns={[
              { key: 'po', label: '구매 오더', render: (r) => <FLink>{r.po}</FLink> },
              { key: 'it', label: '품목', render: (r) => r.item.padStart(5, '0') },
              { key: 'm', label: '자재', render: (r) => <FLink><NameId n={r.materialText} id={r.material} /></FLink> },
              { key: 'sup', label: '공급업체', render: (r) => <FLink><NameId n={r.supplierName} id={r.supplier} /></FLink> },
              { key: 'd', label: '다음 일정 라인 일자', render: (r) => <span className={health(r) === 'overdue' ? 'neg' : ''}>{fmtDate(r.deliveryDate, df)}</span> },
              { key: 's', label: '다음 납품 상태', render: (r) => <Status state={HEALTH_TXT[health(r)].s} text={HEALTH_TXT[health(r)].t} /> },
              { key: 'q', label: '오더 수량', align: 'right', render: (r) => `${fmtQty(r.qty)} ${r.unit}` },
              { key: 'g', label: '납품 대상 수량', align: 'right', render: (r) => `${fmtQty(Math.max(0, r.qty - r.delivered))} ${r.unit}` },
              { key: 'v', label: '순 오더 금액', align: 'right', render: (r) => fmtAmt(r.qty * r.price, cur) },
              { key: 'b', label: '청구 대상 금액', align: 'right', render: (r) => fmtAmt((r.qty - invoiced(r)) * r.price, cur) },
            ]}
          />
        )}
      </div>
    </FioriShell>
  );
}

/** ME2M: selection screen, then the ABAP list "구매 문서" with open quantities per item. */
export function MonitorPOGui({ step }: StepProps) {
  const s = useDemo();
  const nav = useNavigate();
  const rows = useRows();
  const c = s.config;
  const df = c.dateFormat;
  const [list, setList] = useState(false);
  const [cur, setCur] = useState('');
  if (!list) {
    return (
      <GuiWindow title="자재에 대한 구매 문서" tcode={step.tcode} role={step.role} selection
        appToolbar={<><GBtn onClick={() => setList(true)}>실행 (F8)</GBtn><GBtn icon={G.variant} title="변형 가져오기" /><GBtn icon={G.info} title="프로그램 문서" /><GBtn icon={G.listSet}>선택...</GBtn></>}>
        <div className="g-pad"><div className="g-sels">
          <GRange label="자재" w={152} cur /><GRange label="제조업체 부품 번호" w={152} /><GRange label="플랜트" value={c.plant} w={40} /><GRange label="구매 조직" value={c.purchasingOrg} w={40} />
          <GRange label="리스트범위" value="BEST" w={88} single /><GRange label="선택매개변수" w={88} /><GRange label="전표 유형" w={40} /><GRange label="구매 그룹" w={32} /><GRange label="품목 범주" w={16} /><GRange label="계정 지정 범주" w={16} /><GRange label="납품일" w={88} />
          <GRange label="유효 기간 주요 일자" w={88} single /><GRange label="공급가능일 수" w={88} single />
          <GRange label="전표 번호" w={88} /><GRange label="공급업체" w={88} /><GRange label="공급 플랜트" w={40} /><GRange label="자재 그룹" w={80} /><GRange label="증빙일" w={88} /><GRange label="EAN(국제 상품 번호)" w={152} />
          <GRange label="공급업체 자재 번호" w={152} single /><GRange label="공급업체 하위 범위" w={56} single /><GRange label="내역" w={152} single /><GRange label="공급업체 이름" w={152} single />
        </div></div>
      </GuiWindow>
    );
  }
  const lines: ListLine[] = [
    { tone: 'orange', cells: [[0, 'PO'], [11, '유형 공급업체'], [27, '이름'], [62, 'PGp 오더일']] },
    { tone: 'cyan', cells: [[2, '품목'], [8, '자재'], [42, '내역'], [67, '자재 그룹']] },
    { tone: 'cyan', cells: [[2, 'D I A Plnt SLoc'], [30, '오더 수량', 12], [44, 'Un'], [48, '단가', 14], [64, '통화'], [74, 'Un']] },
    { tone: 'rule' },
  ];
  for (const r of rows) {
    const open = Math.max(0, r.qty - r.delivered), bill = r.qty - (r.mine ? s.invoice?.qty ?? 0 : 0);
    const pct = (q: number) => fmtNum((q / r.qty) * 100);
    const on = { cur: cur === r.po, onClick: () => setCur(r.po) };
    lines.push(
      { tone: 'po', ...on, cells: [[0, r.po], [11, 'NB'], [16, r.supplier], [27, r.supplierName], [62, c.purchasingGroup], [66, fmtDate(addDays(r.deliveryDate, -14) > todayIso() ? todayIso() : addDays(r.deliveryDate, -14), df)]] },
      { tone: 'blue', cells: [[2, r.item.padStart(5, '0')], [8, r.material], [42, r.materialText.slice(0, 22)], [67, c.materialGroup]] },
      { tone: 'blue', cells: [[2, 'D'], [8, `${c.plant} ${c.storageLocation}`], [30, fmtQty(r.qty), 12], [44, r.unit], [48, fmtNum(r.price), 14], [64, c.currency], [72, '1', 2], [75, r.unit]] },
      { tone: 'blue', cells: [[5, '미납품'], [30, fmtQty(open), 12], [44, r.unit], [48, fmtNum(open * r.price), 14], [64, c.currency], [69, pct(open), 7], [77, '%']] },
      { tone: 'blue', cells: [[5, '미청구'], [30, fmtQty(bill), 12], [44, r.unit], [48, fmtNum(bill * r.price), 14], [64, c.currency], [69, pct(bill), 7], [77, '%']] },
    );
  }
  const mine = rows.find((r) => r.po === cur)?.mine;
  return (
    <GuiWindow title="자재에 대한 구매 문서" tcode={step.tcode} role={step.role}
      appToolbar={<><GBtn icon={G.detail} title="상세 정보 선택" onClick={mine ? () => nav('/step/preview-po') : undefined} /><GBtn>인쇄 미리보기</GBtn><GBtn>PO 이력</GBtn><GBtn>변경사항</GBtn><GBtn>납품 일정</GBtn><GBtn>서비스</GBtn><GBtn icon={G.variant} title="선택 화면" onClick={() => setList(false)} /></>}>
      <GList cols={80} lines={lines} />
    </GuiWindow>
  );
}
