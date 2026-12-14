/**
 * Phase 11 – Check Supplier Invoice List (F1060A / MIR4)   BPD 4.1.20
 * Phase 12 – Clear GR / IR (MR11, WebGUI in Fiori)           BPD 4.1.23
 */
import { pc } from '../josa';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '@ui5/webcomponents-react';
import { useDemo, grQty } from '../store';
import { addDays, fiscalYear, fmtAmt, fmtDate, fmtNum, fmtQty, todayIso } from '../format';
import { attachments, FBtn, FilterBar, FioriShell, FLink, FormGroup, FTable, FVal, NameId, ObjectPage, outOfScope, ProcessFlow, Status } from '../components/fiori/Fiori';
import { GBtn, GCheck, GField, GGroup, GIcons, GList, GRadio, GRange, GStatus, GTable, GuiWindow, gAmt, type ListLine } from '../components/gui/Gui';
import { G } from '../components/gui/icons';
import { payTermText } from './PurchaseOrder';
import type { StepProps } from './types';

/* ===================================================================== Phase 11 */
const otherInvoices = () => [
  { doc: '5105600212', ref: 'R-88213', supplier: 'Domestic 10 Supplier 1', date: addDays(todayIso(), -5), amount: 3300, status: '전기됨', pay: '지급 보류', mine: false },
  { doc: '5105600207', ref: 'R-88104', supplier: 'Domestic 10 Supplier 2', date: addDays(todayIso(), -12), amount: 1750, status: '전기됨', pay: '지급됨', mine: false },
];

export function DisplayInvoiceFiori({ step }: StepProps) {
  const s = useDemo();
  const c = s.config;
  const df = c.dateFormat;
  const nav = useNavigate();
  const inv = s.invoice!;
  const [open, setOpen] = useState(false);
  const rows = [
    { doc: s.numbers.invoiceDocNumber, ref: inv.reference, supplier: c.supplierName, date: inv.postingDate, amount: inv.amount, status: '전기됨', pay: '지급 대상', mine: true },
    ...otherInvoices(),
  ];
  const dueDisc = addDays(inv.postingDate, 14);
  const due = addDays(inv.postingDate, 45);

  if (!open) {
    return (
      <FioriShell title="공급업체 송장 리스트" role={step.role}>
        <FilterBar fields={[
          { label: '회사 코드', value: <FVal v={c.companyCode} /> },
          { label: '송장 발행처', value: <FVal v="" /> },
          { label: '전기일', value: <FVal v={`${fmtDate(addDays(todayIso(), -30), df)} – ${fmtDate(todayIso(), df)}`} /> },
          { label: '상태', value: <FVal v="전기됨" /> },
        ]} />
        <div className="f-page-body">
          <FTable title="공급업체 송장" count={rows.length} rows={rows} rowKey={(r) => r.doc} nav minRows={8} onRowClick={(r) => (r.mine ? setOpen(true) : outOfScope(`송장 ${r.doc}`))}
            columns={[
              { key: 'd', label: '공급업체 송장', render: (r) => <FLink>{r.doc}</FLink> },
              { key: 'y', label: '회계 연도', render: () => fiscalYear() },
              { key: 'r', label: '참조', render: (r) => r.ref },
              { key: 's', label: '송장 발행처', render: (r) => r.supplier },
              { key: 'p', label: '전기일', render: (r) => fmtDate(r.date, df) },
              { key: 'a', label: '총 금액', align: 'right', render: (r) => fmtAmt(r.amount, c.currency) },
              { key: 'st', label: '상태', render: (r) => <Status state="Positive" text={r.status} /> },
              { key: 'py', label: '지급 상태', render: (r) => <Status state={r.pay === '지급 보류' ? 'Negative' : r.pay === '지급됨' ? 'Positive' : 'Information'} text={r.pay} /> },
            ]} />
        </div>
      </FioriShell>
    );
  }

  const one = '1 품목';
  return (
    <FioriShell title="공급업체 송장" role={step.role} onBack={() => setOpen(false)}>
      <ObjectPage
        icon="receipt" title={s.numbers.invoiceDocNumber} subtitle={`공급업체 송장 · 회계 연도 ${fiscalYear()}`}
        actions={<><FBtn trans>역분개</FBtn><FBtn trans>복사</FBtn><FBtn trans>관련 앱</FBtn></>}
        status={<Status state="Positive" text="전기됨" />}
        kpis={[{ label: '총 송장 금액', value: fmtAmt(inv.amount, c.currency) }, { label: '송장 발행처', value: `${c.supplierName} (${c.supplierNumber})` }]}
        sections={[
          { title: '일반 정보', content: <FormGroup fields={[
            { label: '트랜잭션', value: '송장' }, { label: '송장 일자', value: fmtDate(inv.invoiceDate, df) }, { label: '회사 코드', value: `${c.companyName} (${c.companyCode})` }, { label: '전기일', value: fmtDate(inv.postingDate, df) },
            { label: '참조', value: inv.reference }, { label: '분개', value: s.numbers.accountingDocNumber }, { label: '지급 조건', value: `${payTermText(c.paymentTerms)} (${c.paymentTerms})`, help: 'paymentTerms' },
          ]} /> },
          { title: '구매 문서 참조', bare: true, content: (
            <FTable section title="항목" count={1} minRows={3} rowKey={() => '1'} rows={[1]} columns={[
              { key: 'i', label: '송장 항목', render: () => '1' },
              { key: 'm', label: '내역', render: () => <NameId n={c.materialDescription} id={c.materialNumber} /> },
              { key: 'po', label: '구매 문서/항목', render: () => <FLink onClick={() => nav('/step/preview-po')}>{s.numbers.poNumber}/10</FLink> },
              { key: 'gr', label: '입고 참조', render: () => <FLink onClick={() => nav('/step/gr-detail')}>{s.grDocs.map((d) => d.docNo).join(', ')}</FLink> },
              { key: 'a', label: '금액', align: 'right', render: () => fmtAmt(inv.amount, c.currency) },
              { key: 'q', label: '수량', align: 'right', render: () => `${fmtQty(inv.qty)} ${c.unit}` },
              { key: 'g', label: 'G/L 계정', render: () => <NameId n="GR/IR" id={c.glGrir} /> },
              { key: 't', label: '세금 코드', render: () => c.taxCode },
            ]} />
          ) },
          { title: '세금', content: <FormGroup fields={[{ label: '세금 코드', value: `매입세 0% (${c.taxCode})` }, { label: '세금 기준 금액', value: fmtAmt(inv.amount, c.currency) }, { label: '세액', value: fmtAmt(0, c.currency) }]} /> },
          { title: '타임라인', content: (
            <div className="timeline">
              {[
                { d: inv.invoiceDate, t: '송장 일자', i: 'document' },
                { d: inv.postingDate, t: '전기일', i: 'accept' },
                { d: dueDisc, t: '현금 할인 기한 (3%)', i: 'lead' },
                { d: due, t: '순 지급 기한', i: 'appointment' },
              ].map((e) => <div key={e.t} className="timeline-item"><Icon name={e.i} /><b>{fmtDate(e.d, df)}</b><span>{e.t}</span></div>)}
            </div>
          ) },
          { title: '프로세스 흐름', content: <ProcessFlow nodes={[
            { lane: '구매 오더', icon: 'sales-document', id: s.numbers.poNumber, link: one }, { lane: '자재 문서', icon: 'documents', id: s.grDocs[0]?.docNo ?? '', link: one },
            { lane: '공급업체 송장', icon: 'receipt', id: s.numbers.invoiceDocNumber, link: one, cur: true }, { lane: '회계 전표', icon: 'accounting-document-verification', id: s.numbers.accountingDocNumber },
          ]} /> },
          { title: '노트', content: <textarea className="f-textarea" rows={4} aria-label="노트" readOnly /> },
          attachments,
        ]}
      />
    </FioriShell>
  );
}

export function DisplayInvoiceGui({ step }: StepProps) {
  const s = useDemo();
  const c = s.config;
  const df = c.dateFormat;
  const inv = s.invoice!;
  const [fi, setFi] = useState(false);
  return (
    <GuiWindow title={`송장 전표 ${s.numbers.invoiceDocNumber} ${fiscalYear()} 표시`} tcode={step.tcode} role={step.role}
      appToolbar={<><GBtn onClick={() => setFi(!fi)}>후속 전표</GBtn><GBtn>역분개</GBtn><GBtn>메시지</GBtn></>}>
      <div className="g-pad">
        {fi ? <>
          <div className="g-row">
            <GField label="전표 번호" value={s.numbers.accountingDocNumber} w={100} lw={80} />
            <GField label="회사 코드" value={c.companyCode} w={50} lw={70} />
            <GField label="전표 유형" value="RE" w={40} lw={70} />
          </div>
          <GTable minRows={4} rows={[
            { n: '1', pk: '31', acc: c.supplierNumber, t: c.supplierName, a: -inv.amount },
            { n: '2', pk: '86', acc: c.glGrir, t: 'GR/IR Clearing - Purchased Goods', a: inv.amount },
          ]} rowKey={(r) => r.n} columns={[
            { key: 'n', label: '품목', w: 40, render: (r) => r.n },
            { key: 'pk', label: 'PK', w: 30, render: (r) => r.pk },
            { key: 'a', label: '계정', w: 90, render: (r) => r.acc },
            { key: 't', label: '내역', w: 230, render: (r) => r.t },
            { key: 'm', label: '금액', w: 110, align: 'right', render: (r) => gAmt(r.a) },
            { key: 'c', label: '통화', w: 40, render: () => c.currency },
          ]} />
        </> : <>
          <div className="g-cols">
            <div>
              <GField label="송장 일자" value={fmtDate(inv.invoiceDate, df)} w={90} lw={100} />
              <GField label="참조" value={inv.reference} w={150} lw={100} />
              <GField label="전기일" value={fmtDate(inv.postingDate, df)} w={90} lw={100} />
              <GField label="금액" value={fmtNum(inv.amount)} w={110} lw={100} align="right" suffix={c.currency} />
              <GField label="지급 조건" value={c.paymentTerms} w={50} lw={100} suffix={payTermText(c.paymentTerms)} />
            </div>
            <div className="g-vendor-box"><b>공급업체 {c.supplierNumber}</b><br />{c.supplierName}<br />{c.supplierCity}</div>
          </div>
          <GTable minRows={3} rows={[1]} rowKey={() => '1'} columns={[
            { key: 'i', label: '품목', w: 40, render: () => '1' },
            { key: 'a', label: '금액', w: 100, align: 'right', render: () => fmtNum(inv.amount) },
            { key: 'q', label: '수량', w: 70, align: 'right', render: () => fmtQty(inv.qty) },
            { key: 'po', label: '구매 오더', w: 90, render: () => s.numbers.poNumber },
            { key: 'it', label: '품목', w: 40, render: () => '10' },
            { key: 't', label: 'PO 텍스트', w: 220, render: () => c.materialDescription },
            { key: 'tc', label: '세금 코드', w: 50, render: () => c.taxCode },
          ]} />
        </>}
      </div>
    </GuiWindow>
  );
}

/* ===================================================================== Phase 12 */
function useClearingRows() {
  const s = useDemo();
  const c = s.config;
  const grVal = grQty(s) * c.netPrice;
  const irVal = s.invoice?.amount ?? 0;
  return [
    { po: s.numbers.poNumber, item: '10', supplier: c.supplierName, material: c.materialNumber, text: c.materialDescription, date: s.poCreatedAt ?? todayIso(), grQ: grQty(s), irQ: s.invoice?.qty ?? 0, grV: grVal, irV: irVal, diff: Math.round((grVal - irVal) * 100) / 100, mine: true },
    { po: '4500000411', item: '10', supplier: 'Domestic 10 Supplier 1', material: 'TG0012', text: 'Trading Good 0012,PD,Regular Proc.', date: addDays(todayIso(), -41), grQ: 120, irQ: 110, grV: 3600, irV: 3300, diff: 300, mine: false },
    { po: '4500000398', item: '10', supplier: 'Domestic 10 Supplier 2', material: 'TG0021', text: 'Trading Good 0021,Reorder Point', date: addDays(todayIso(), -55), grQ: 80, irQ: 75, grV: 2080, irV: 1950, diff: 130, mine: false },
  ];
}

/** MR11: selection screen, then the list of open GR/IR items. Same screen in SAP GUI and, as WebGUI, inside Fiori. */
function Clearing({ step, webgui }: StepProps & { webgui?: boolean }) {
  const s = useDemo();
  const c = s.config;
  const rows = useClearingRows();
  const [executed, setExecuted] = useState(s.cleared);
  const [sel, setSel] = useState<string[]>(['4500000411']);
  const run = <GBtn emph={webgui} onClick={() => setExecuted(true)}>실행 (F8)</GBtn>;
  const clear = <GBtn emph={webgui} disabled={s.cleared || !sel.length || rows.filter((r) => sel.includes(r.po)).every((r) => r.diff === 0)} icon={G.save} onClick={() => s.clearGRIR()}>전기</GBtn>;
  const main = executed ? clear : run;
  // The list holds items with a difference only; a balanced order is reported in the status bar.
  const lines: ListLine[] = [
    { tone: 'orange', cells: [[2, '구매 문서'], [14, '품목'], [19, '구매오더일'], [30, '이름'], [54, '자재'], [72, 'Plnt 내역'], [114, 'OUn GR-IV']] },
    { tone: 'cyan', cells: [[2, '구매 문서'], [14, '품목'], [19, '계정키이름'], [34, 'FYrRef 참조 전표'], [51, '품목'], [56, '입고 수량', 14], [70, '송장 수량', 14], [84, '차이 수량', 14], [98, '차이 금액', 14], [114, '내역']] },
    { tone: 'rule' },
  ];
  rows.filter((r) => r.diff !== 0).forEach((r) => {
    const flip = () => setSel((x) => (x.includes(r.po) ? x.filter((y) => y !== r.po) : [...x, r.po]));
    lines.push(
      { tone: 'po', cells: [[2, r.po], [14, r.item, 4], [19, fmtDate(r.date, c.dateFormat)], [30, r.supplier], [54, r.material], [72, c.plant], [77, r.text], [114, c.unit]] },
      { tone: 'white', cells: [[0, <input key="c" type="checkbox" aria-label={`구매 문서 ${r.po} 선택`} checked={sel.includes(r.po)} disabled={s.cleared} onChange={flip} />], [2, r.po], [14, r.item, 4], [19, 'GR/IR 반제'], [56, fmtQty(r.grQ), 14], [70, fmtQty(r.irQ), 14], [84, fmtQty(r.grQ - r.irQ), 14], [98, gAmt(r.diff), 14]] },
      { tone: 'rule' },
    );
  });
  const tools = <div className="g-alv-tools g-list-tools" role="toolbar" aria-label="ALV 도구 모음"><GIcons items={[['selAll', '모두 선택', false, () => setSel(rows.map((r) => r.po))], ['selNone', '모두 선택 해제', false, () => setSel([])], null, ['sortAsc', '오름차순 정렬'], ['sortDesc', '내림차순 정렬'], ['filter', '필터 설정'], null, ['sum', '합계'], ['subtotal', '소계', true], null, ['export', '내보내기'], ['info', '정보'], ['print', '인쇄'], null, ['help', '도움말'], null, ['colFirst', '첫 열'], ['colPrev', '이전 열'], ['colNext', '다음 열'], ['colLast', '마지막 열']]} /><span className="g-spacer" /><GBtn icon={G.gear} title="설정" menu /></div>;
  return (
    <GuiWindow title={step.guiTitle} tcode={step.tcode} role={step.role} webgui={webgui} footer={main} selection={!executed}
      appToolbar={<>{!webgui && main}{executed ? <GBtn icon={G.glasses}>구매 오더</GBtn> : <GBtn icon={G.variant} title="변형 가져오기">{webgui ? '변형 가져오기' : undefined}</GBtn>}</>}>
      {executed && tools}
      <div className="g-pad">
        {!executed ? <>
          <GGroup title="전표 헤더 데이터">
            <GField open label="회사 코드" value={c.companyCode} w={40} lw={132} cur={!webgui} suffix={<span style={{ paddingLeft: 70 }}>{c.companyName}</span>} help="companyCode" />
            <GField open label="전기일" value={fmtDate(todayIso(), c.dateFormat)} w={86} lw={132} />
            <GField open label="참조" value="" w={134} lw={132} /><GField open label="전표 헤더텍스트" value="" w={206} lw={132} />
          </GGroup>
          <GGroup title="선택">
            <GRange label="공급업체" w={86} /><GRange label="운송업체" w={86} /><GRange label="구매 조직" w={40} value={c.purchasingOrg} /><GRange label="구매 그룹" w={32} /><br />
            <GRange label="플랜트" w={40} value={c.plant} /><GRange label="구매 문서" w={86} /><GRange label="품목" w={46} /><GRange label="구매 오더일" w={86} value={fmtDate(`${Number(todayIso().slice(0, 4)) - 1}-01-01`, c.dateFormat)} to={fmtDate(todayIso(), c.dateFormat)} multi={false} /><GRange label="구매 문서 범주" w={16} single button /><GRange label="오더 유형" w={40} />
            <GGroup title="과잉 유형"><div><GCheck open label="납품 초과" checked /></div><div><GCheck open label="송장 초과" checked={false} /></div></GGroup>
            <GGroup title="반제"><div style={{ display: 'grid', gridTemplateColumns: '264px auto', justifyContent: 'start' }}><GCheck open label="GR/IR 임시 계정" checked /><GCheck open label="ERS 구매오더" checked={false} /><GCheck open label="납품원가계정" checked /><GCheck open label="ERS - 납품 비용" checked={false} /></div></GGroup>
            <GGroup title="제한사항"><GCheck open label="차액 송장 처리" checked={false} /></GGroup>
            <GRange label="주요 일자 전 마지막 이동" w={86} value={fmtDate(todayIso(), c.dateFormat)} single /><GRange label="수량차이 이하/동일" w={46} value="100,0" single suffix="백분율" /><GRange label="금액차이 이하/동일" w={134} single suffix={c.currency} />
          </GGroup>
          <GGroup title="처리">
            <div className="g-field"><label style={{ width: 250 }}>자동 반제</label><GRadio label="" checked={false} /></div>
            <div className="g-field"><label style={{ width: 250 }}>리스트준비</label><GRadio label="" checked /><GField open label="레이아웃" value="" w={102} lw={240} /></div>
          </GGroup>
        </> : (
          <>
            <div className="g-mono g-list-head"><span>회사 코드</span>{c.companyCode} {c.companyName}<br /><span>통화</span>{c.currency}</div>
            <GList cols={126} lines={lines} />
          </>
        )}
        {executed && !s.cleared && rows[0].diff === 0 && <GStatus type="I">구매 오더 {rows[0].po}: GR/IR 차이 없음 (3-way match 완료)</GStatus>}
        {s.cleared && <GStatus>계정 유지보수 전표 {s.numbers.clearingDocNumber} / {fiscalYear()}{pc(fiscalYear(), '이')} 전기되었습니다</GStatus>}
      </div>
    </GuiWindow>
  );
}

export const ClearGRIRFiori = ({ step }: StepProps) => (
  <FioriShell title="입고/송장 수령 임시 계정 유지보수" role={step.role}>
    <div className="webgui-host"><Clearing step={step} webgui /></div>
  </FioriShell>
);
export const ClearGRIRGui = ({ step }: StepProps) => <Clearing step={step} />;
