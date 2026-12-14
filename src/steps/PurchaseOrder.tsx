/**
 * Purchase order object in three modes, shared by
 *  Phase 2 Create Purchase Order (F0842A / ME21N)      BPD 4.1.2
 *  Phase 4 Preview Purchase Order (F0842A / ME23N)     BPD 4.1.4
 *  Phase 5 Change Purchase Order  (F0842A / ME22N)     BPD 4.1.5
 */
import { jo, pc } from '../josa';
import { ReactNode, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dialog, Icon, MessageStrip } from '@ui5/webcomponents-react';
import { useDemo, netValue, DemoConfig, CHANGE_DELAY_DAYS } from '../store';
import { addDays, fmtAmt, fmtDate, fmtNum, fmtQty, todayIso } from '../format';
import { ROLE_USER } from '../steps';
import {
  attachments, attachmentsDisplay, FBtn, FDate, FEdit, FInput, FioriShell, FLink, FooterBar, FormGrid, FormGroup, FTable, FVal, ITEM_NOTE_TYPES, Notes, ObjectPage, ProcessFlow, showToast, Status, StatusState, ValueHelp,
} from '../components/fiori/Fiori';
import { GBtn, GCheck, GDate, GEditor, GField, GIcons, GSect, GTable, GTabs, GuiWindow } from '../components/gui/Gui';
import { G } from '../components/gui/icons';
import { DocTypeLine, ITEM_TOOLS, ItemPicker } from '../components/gui/Transactions';
import { Help } from '../components/Help';
import { useSharedState } from '../sharedState';
import type { StepProps } from './types';

type Mode = 'create' | 'display' | 'edit';

const PAYTERM_TEXT: Record<string, string> = {
  '0001': '즉시 지급, 공제 없음',
  '0002': '14일 이내 2%, 30일 순액',
  '0003': '14일 3%, 30일 2%, 45일 순액',
};
/** Cash discount days / percentages and net days of each payment term. */
const PAYTERM_DAYS: Record<string, [string, string][]> = { '0001': [['0', '0.000'], ['0', '0.000'], ['0', '']], '0002': [['14', '2.000'], ['0', '0.000'], ['30', '']], '0003': [['14', '3.000'], ['30', '2.000'], ['45', '']] };
/** Suppliers offered by the value help while a new order is entered. */
const SUPPLIERS = [
  { no: '10300001', name: 'Domestic 10 Supplier 1', city: 'Hamburg', zip: '20095', region: '02' },
  { no: '10300002', name: 'Domestic 10 Supplier 2', city: 'München', zip: '80331', region: '09' },
  { no: '10300003', name: 'Domestic DE Supplier 3', city: 'Berlin', zip: '10115', region: '11' },
  { no: '10300006', name: 'Domestic DE Supplier 6 (Returns)', city: 'Köln', zip: '50667', region: '05' },
  { no: '10300080', name: 'Inlandslieferant DE 80', city: 'Walldorf', zip: '69190', region: '08' },
];
export const payTermText = (t: string) => PAYTERM_TEXT[t] ?? '';

export function poStatusView(st: string): { state: StatusState; text: string } {
  switch (st) {
    case 'None': return { state: 'None', text: '초안' };
    case 'Pending Approval': return { state: 'Critical', text: '승인 중' };
    case 'Approved': return { state: 'Positive', text: '보냄' };
    case 'Created': return { state: 'Positive', text: '보냄' };
    case 'Rejected': return { state: 'Negative', text: '반려됨' };
    case 'Goods Received': return { state: 'Information', text: '입고 완료' };
    case 'Invoiced': return { state: 'Positive', text: '송장 처리됨' };
    default: return { state: 'None', text: st };
  }
}

/* ------------------------------------------------------------------ printable PO */
export function PoPrintDoc() {
  const s = useDemo();
  const c = s.config;
  const df = c.dateFormat;
  return (
    <div className="pdf-page">
      <div className="pdf-head">
        <div>
          <div className="pdf-company">{c.companyName}</div>
          <div className="pdf-small">Company Code {c.companyCode} · Plant {c.plant} {c.plantName}</div>
        </div>
        <div className="pdf-doc-title">구매 오더<br /><span>Purchase Order</span></div>
      </div>
      <div className="pdf-cols">
        <div className="pdf-box">
          <div className="pdf-label">공급업체</div>
          <b>{c.supplierName}</b><br />공급업체 번호 {c.supplierNumber}<br />{c.supplierCity}, Germany
        </div>
        <div className="pdf-box">
          <div className="pdf-grid">
            <span>PO 번호</span><b>{s.numbers.poNumber}</b>
            <span>PO 일자</span><b>{fmtDate(s.poCreatedAt ?? todayIso(), df)}</b>
            <span>구매 그룹</span><b>{c.purchasingGroup}</b>
            <span>통화</span><b>{c.currency}</b>
          </div>
        </div>
      </div>
      <div className="pdf-small" style={{ margin: '14px 0 6px' }}>납품 주소: {c.companyName}, {c.plantName}, 저장 장소 {c.storageLocation}</div>
      <table className="pdf-table">
        <thead><tr><th>품목</th><th>자재 / 내역</th><th>납품일</th><th className="r">수량</th><th className="r">단가</th><th className="r">금액</th></tr></thead>
        <tbody>
          <tr>
            <td>00010</td>
            <td><b>{c.materialNumber}</b><br />{c.materialDescription}</td>
            <td>{fmtDate(c.deliveryDate, df)}</td>
            <td className="r">{fmtQty(c.quantity)} {c.unit}</td>
            <td className="r">{fmtNum(c.netPrice)}</td>
            <td className="r">{fmtNum(netValue(c))}</td>
          </tr>
        </tbody>
        <tfoot>
          <tr><td colSpan={5} className="r">순 총액</td><td className="r"><b>{fmtAmt(netValue(c), c.currency)}</b></td></tr>
        </tfoot>
      </table>
      <div className="pdf-terms">
        <div><span className="pdf-label">지급 조건</span>{c.paymentTerms} – {payTermText(c.paymentTerms)}</div>
        <div><span className="pdf-label">인도 조건</span>{c.incoterms} – Ex Works, VENDOR</div>
        <div><span className="pdf-label">세금 코드</span>{c.taxCode} – 매입세 0%</div>
      </div>
      <div className="pdf-foot">본 구매 오더 번호를 모든 납품서와 송장에 기재하여 주십시오. · {c.companyName}</div>
    </div>
  );
}

export function PdfDialog({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  return (
    <Dialog open={open} headerText={title} onClose={onClose} stretch
      footer={<div className="f-dialog-footer"><FBtn onClick={onClose}>닫기</FBtn></div>}>
      <div className="pdf-viewer">
        <div className="pdf-toolbar"><span>{title}.pdf</span><span>1 / 1</span><span>100%</span></div>
        {children}
      </div>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ Fiori object page */
type Draft = Pick<DemoConfig, 'quantity' | 'netPrice' | 'deliveryDate' | 'storageLocation'>;
/** Change-mode draft: the supplier's requested new delivery date is already proposed. */
const changeDraft = (c: DemoConfig, propose: boolean): Draft =>
  ({ quantity: c.quantity, netPrice: c.netPrice, deliveryDate: propose ? addDays(c.deliveryDate, CHANGE_DELAY_DAYS) : c.deliveryDate, storageLocation: c.storageLocation });

function FioriPo({ step, mode: stepMode }: StepProps & { mode: Mode }) {
  const s = useDemo();
  const nav = useNavigate();
  const c = s.config;
  const df = c.dateFormat;
  const [draft, setDraft] = useSharedState<Draft>(`chg:${s.numbers.poNumber}:${s.changeLog.length}`, changeDraft(c, s.changeLog.length === 0));
  // After saving a change the app returns to display mode; "편집" starts the next change.
  const [editing, setEditing] = useState(stepMode === 'edit');
  const mode: Mode = stepMode === 'edit' && !editing ? 'display' : stepMode;
  const [item, setItem] = useState(false);
  const [dlg, setDlg] = useState<'' | 'pdf' | 'status' | 'log' | 'supplier'>('');
  const [ownSupplier] = useState({ no: c.supplierNumber, name: c.supplierName, city: c.supplierCity, zip: '10115', region: '11' });
  const workflow = s.optionalEnabled['approve-po'];
  const released = !['None', 'Pending Approval', 'Rejected'].includes(s.poStatus);

  const editable = mode !== 'display';
  // In create mode edits go straight into the shared config; in change mode into a local draft.
  const val: Draft = mode === 'edit' ? draft : { quantity: c.quantity, netPrice: c.netPrice, deliveryDate: c.deliveryDate, storageLocation: c.storageLocation };
  const upd = (p: Partial<Draft>) => (mode === 'edit' ? setDraft({ ...draft, ...p }) : s.setConfig(p));
  const value = Math.round(val.quantity * val.netPrice * 100) / 100;
  const st = poStatusView(s.poStatus);
  const grTotal = s.grDocs.reduce((a, d) => a + d.qty, 0);

  const order = () => {
    if (mode === 'create') {
      s.createPO();
      showToast(`구매 오더 ${jo(s.numbers.poNumber, '이')} 생성되었습니다`);
      return;
    }
    if (draft.quantity === c.quantity && draft.netPrice === c.netPrice && draft.deliveryDate === c.deliveryDate) {
      showToast('변경된 데이터가 없습니다');
      return;
    }
    s.changePO({ quantity: draft.quantity, netPrice: draft.netPrice, deliveryDate: draft.deliveryDate });
    showToast(`구매 오더 ${jo(s.numbers.poNumber, '이')} 저장되었습니다`);
    setItem(false);
    setEditing(false);
  };
  const edit = () => (stepMode === 'edit' ? setEditing(true) : nav('/step/change-po'));

  const num = (v: string) => Number(v.replace(/,/g, '')) || 0;
  const stop = (n: ReactNode) => <span onClick={(e) => e.stopPropagation()}>{n}</span>;
  /** Maintainable header value: input with value help while editing, text otherwise. */
  const hv = (v: string, label = '') => (editable ? <FEdit key={v} vh label={label} init={v} /> : v);
  const ed = (label: string, v = '', align?: 'right') => (editable ? <FEdit key={v} label={label} init={v} align={align} /> : v);
  const sel = (label: string, opts: string[]) => (editable ? <select className="f-select" aria-label={label}>{opts.map((o) => <option key={o}>{o}</option>)}</select> : opts[0]);
  const unit = (u: string, label: string) => (editable ? <FEdit vh w={66} label={label} init={u} /> : u);
  const badQty = editable && val.quantity <= 0, badPrice = editable && val.netPrice <= 0;
  const errors = Number(badQty) + Number(badPrice);
  const issue = errors ? 'error' as const : undefined;
  const qtyField = (w: number) => editable ? stop(<span className="f-pair"><FInput label="오더 수량" value={val.quantity} w={w} align="right" error={badQty} onChange={(v) => upd({ quantity: num(v) })} />{unit(c.unit, '오더 단위')}</span>) : `${fmtQty(val.quantity)} ${c.unit}`;
  const priceField = (w: number) => editable ? stop(<><FInput label="오더 단가" value={val.netPrice} w={w} align="right" error={badPrice} onChange={(v) => upd({ netPrice: num(v) })} /> {c.currency}</>) : `${fmtNum(val.netPrice)} ${c.currency}`;

  const footer = mode === 'create' && s.poStatus === 'None' ? (
    <FooterBar errors={errors} note="드래프트 업데이트됨">
      <FBtn emph onClick={order} disabled={value <= 0}>오더</FBtn>
      <FBtn trans onClick={() => nav('/step/launchpad')}>드래프트 무시</FBtn>
    </FooterBar>
  ) : mode === 'edit' ? (
    <FooterBar errors={errors} note="드래프트 업데이트됨">
      <FBtn emph onClick={order} disabled={value <= 0}>오더</FBtn>
      <FBtn trans onClick={() => nav('/step/preview-po')}>취소</FBtn>
    </FooterBar>
  ) : undefined;

  const terms = PAYTERM_DAYS[c.paymentTerms] ?? PAYTERM_DAYS['0001'];
  const sup = SUPPLIERS.find((x) => x.no === c.supplierNumber) ?? ownSupplier;
  const poTitle = mode === 'create' ? '신규 구매 오더' : s.numbers.poNumber;

  const yn = (label: string, on: boolean) => (editable ? <input type="checkbox" className="f-checkbox" aria-label={label} defaultChecked={on} /> : on ? '예' : '아니오');
  /** Pricing procedure of the item; without a quantity (`pct`, `flat`) the condition has no pricing unit. */
  const cond = (k: string, n: string, rate: number, o: { pct?: boolean; unit?: string; flat?: boolean } = {}) => ({ k, n, rate, ...o });
  const conditions = [
    cond('PPR0', '총 가격 기본값', val.netPrice), cond('', '총액', val.netPrice), cond('DRG1', '% 총액 1', 0, { pct: true }), cond('DRN1', '% 순액 1', 0, { pct: true }), cond('RA00', '순액 대비 할인(%)', 0, { pct: true }),
    cond('RB00', '금액 할인', 0, { flat: true }), cond('ZA00', '단가의 부가금 %', 0, { pct: true }), cond('ZB00', '부가금(값)', 0), cond('ZF00', '부가금(값)', 0, { flat: true }), cond('DRQ1', '수량 1에 대한 +/-', 0), cond('DRV1', '고정 금액 1', 0, { flat: true }),
    cond('DRW1', '총 중량의 +/-', 0, { unit: 'KG' }), cond('', '부가금/할인 합계', 0), cond('', '정가', val.netPrice), cond('', '정가 2(운임 포함)', val.netPrice), cond('', '총액', val.netPrice),
  ].map((r, i) => ({ ...r, id: String(i) }));
  const ro = (v: ReactNode) => <span className="f-ro">{v}</span>;
  type Cond = (typeof conditions)[number];
  const byQty = (r: Cond) => !r.pct && !r.flat;
  const cu = (r: Cond) => r.unit ?? c.unit;

  const itemPage = (
    <ObjectPage key="item"
      breadcrumb={[{ label: mode === 'create' ? '신규 구매 오더' : s.numbers.poNumber, onClick: () => setItem(false) }]}
      title="10" subtitle="표준" noShare={mode === 'create'}
      actions={mode === 'display' && <FBtn emph onClick={edit} disabled={s.poStatus === 'Invoiced'}>편집</FBtn>}
      status={mode === 'create' ? '–' : <Status state={st.state} text={st.text} />}
      kpis={[{ label: '', value: `${c.supplierName} (${c.supplierNumber})` }, { label: '제품', value: `${c.materialDescription} (${c.materialNumber})` }, { label: '품목 금액', value: fmtAmt(value, c.currency) }]}
      footer={footer}
      sections={[
        { title: '일반 정보', content: <FormGrid groups={[
          { fields: [{ label: '자재', value: hv(`${c.materialDescription} (${c.materialNumber})`, '자재'), help: 'material' }, { label: '내역', value: ed('내역', c.materialDescription) }] },
          { fields: [{ label: '플랜트', value: hv(`${c.plantName} (${c.plant})`, '플랜트'), help: 'plant' }, { label: '배치', value: hv('', '배치') }, { label: '공급업체 배치', value: ed('공급업체 배치') }] },
          { fields: [{ label: '오더 수량', value: qtyField(90) }, { label: '오더 단가', value: priceField(90) }, { label: '가격 단위', value: `1 ${c.unit}` }, { label: '순 오더 금액', value: fmtAmt(value, c.currency), help: 'netValue' }] },
          { fields: [{ label: '항목 범주', value: sel('항목 범주', ['표준', '위탁', '외주 가공', '제3자']) }, { label: '자재 그룹', value: hv(c.materialGroup, '자재 그룹') }, { label: '제품 유형 그룹', value: '자재 (1)' }, { label: '서비스 이행자', value: hv('', '서비스 이행자') }, { label: '계정 지정 범주', value: hv('', '계정 지정 범주') }] },
        ]} /> },
        { title: '납품처 주소', content: <FormGrid groups={[
          { title: '주소', fields: [{ label: '전체 이름', value: ed('전체 이름', c.plantName) }, { label: '도로 주소', value: ed('도로 주소', 'Dietmar-Hopp-Allee') }, { label: '번지', value: ed('번지', '16') }] },
          { title: '\u00a0', fields: [{ label: '우편번호', value: ed('우편번호', '69190') }, { label: '도시', value: ed('도시', 'Walldorf') }] },
          { title: '\u00a0', fields: [{ label: '지역', value: hv('Baden-Württemberg (08)', '지역') }, { label: '국가/지역 키', value: hv('독일 (DE)', '국가/지역 키') }] },
          { title: '주소 참조', fields: [{ label: '주소', value: hv('23480', '주소') }] },
        ]} /> },
        { title: '프로세스 제어', content: <FormGrid groups={[
          { fields: [{ label: '입고', value: yn('입고', true) }] }, { fields: [{ label: '비평가 입고', value: yn('비평가 입고', false) }] },
          { fields: [{ label: '입고 기준 송장 검증', value: yn('입고 기준 송장 검증', true), help: 'grBasedIv' }, { label: '송장 수령', value: yn('송장 수령', true) }] },
          { fields: [{ label: '최종 송장', value: yn('최종 송장', s.poStatus === 'Invoiced') }, { label: '납품 완료됨', value: yn('납품 완료됨', grTotal >= c.quantity) }] },
        ]} /> },
        { title: '납품 세부사항', content: <FormGrid groups={[
          { fields: [{ label: '초과 납품 허용 한도', value: editable ? ed('초과 납품 허용 한도', '0.0', 'right') : '0.0 %' }] }, { fields: [{ label: '미달 납품 허용 한도', value: editable ? ed('미달 납품 허용 한도', '0.0', 'right') : '0.0 %' }] },
          { fields: [{ label: '무제한 초과 납품 허용', value: yn('무제한 초과 납품 허용', false) }, { label: '출발지에서 수령', value: yn('출발지에서 수령', false) }] },
          { fields: [{ label: '저장 장소', value: editable ? <FInput vh label="저장 장소" value={val.storageLocation} onChange={(v) => upd({ storageLocation: v })} /> : `Standard storage 1 (${val.storageLocation})`, help: 'sloc' }, { label: '출하 지시', value: hv('', '출하 지시') }] },
        ]} /> },
        { title: '인코텀스', content: <FormGrid groups={[
          { fields: [{ label: '인코텀스 버전', value: sel('인코텀스 버전', ['버전 없음', 'Incoterms 2020', 'Incoterms 2010']) }] }, { fields: [{ label: '인코텀스', value: hv(`공장 인도 (${c.incoterms})`, '인코텀스'), help: 'incoterms' }] }, { fields: [{ label: '인코텀스 장소 1', value: ed('인코텀스 장소 1', 'VENDOR') }] },
        ]} /> },
        { title: '참조 오브젝트', content: <FormGrid groups={[
          { fields: [{ label: '구매 정보 레코드', value: '5300000215' }, { label: '정보 레코드 업데이트', value: yn('정보 레코드 업데이트', true) }] },
          { fields: [{ label: '구매 계약', value: hv('', '구매 계약') }, { label: '품목', value: ed('계약 품목') }] },
          { fields: [{ label: '구매 요청', value: s.poFromPr || s.prStatus !== 'Open' ? <FLink onClick={() => nav('/step/process-pr')}>{s.numbers.prNumber}</FLink> : '' }, { label: '구매 요청 품목', value: s.poFromPr || s.prStatus !== 'Open' ? '10' : '' }] },
        ]} /> },
        { title: '세금', content: <FormGrid groups={[{ fields: [{ label: '세금 코드', value: hv(`${c.taxCode} (매입세 0%)`, '세금 코드'), help: 'taxCode' }] }, { fields: [{ label: '조세 관할 구역', value: hv('', '조세 관할 구역') }] }]} /> },
        { title: '가격결정', content: (
          <div className="f-pricing-wrap">
            <div className="f-table-toolbar"><span className="f-shell-spacer" /><label className="f-search"><input placeholder="검색" aria-label="가격결정 검색" /><Icon name="search" /></label><button className="f-icon-btn" aria-label="설정" title="설정"><Icon name="action-settings" /></button></div>
            <div className="f-pricing-scroll"><div className="f-pricing"><FTable resp rowKey={(r) => r.id} rows={conditions} columns={[
              { key: 'k', label: '조건 유형', width: '96px', render: (r) => ro(r.k) }, { key: 'n', label: '내역', render: (r) => ro(r.n) },
              { key: 'a', label: '금액', align: 'right', render: (r) => ro(r.pct ? '0.000' : fmtNum(r.rate)) }, { key: 'cu', label: '통화', width: '70px', render: (r) => ro(r.pct ? '%' : c.currency) },
              { key: 'p', label: '가격결정 단위', align: 'right', width: '76px', render: (r) => byQty(r) && ro('1') }, { key: 'u', label: '조건 단위', width: '84px', render: (r) => byQty(r) && ro(cu(r)) },
              { key: 'b', label: '조건 기준', align: 'right', render: (r) => ro(byQty(r) ? (r.unit ? '0' : fmtQty(val.quantity)) : fmtNum(value)) }, { key: 'bu', label: '조건 기준 단위', width: '100px', render: (r) => ro(byQty(r) ? cu(r) : c.currency) },
              { key: 'v', label: '조건 금액', align: 'right', render: (r) => ro(fmtNum(r.rate * val.quantity)) }, { key: 'd', label: '전표 통화', width: '80px', render: () => ro(c.currency) }, { key: 'm', label: '수동으로 변경됨', width: '110px', render: () => '' },
            ]} /></div></div>
          </div>
        ) },
        { title: '일정 라인', bare: true, content: (
          <FTable section nav title="일정 라인" count={1} rowKey={() => '1'} rows={[1]} columns={[
            { key: 'l', label: '일정 라인', render: () => <b>1</b> },
            { key: 'd', label: '납품일', render: () => editable ? <FDate df={df} w={130} value={val.deliveryDate} onChange={(v) => upd({ deliveryDate: v })} /> : fmtDate(val.deliveryDate, df) },
            { key: 's', label: '수행 기간 시작', render: () => '' }, { key: 'e', label: '수행 기간 종료', render: () => '' },
            { key: 'q', label: '예정 수량', align: 'right', render: () => `${fmtQty(val.quantity)} ${c.unit}` },
          ]} />
        ) },
        { title: '무역 규제 준수', content: <div className="f-empty-card" /> },
        { title: '공급업체 확인 관리', content: <FormGrid groups={[
          { fields: [{ label: '확인 관리', value: hv('확인', '확인 관리') }] }, { fields: [{ label: '발주 확인', value: ed('발주 확인') }] }, { fields: [{ label: '확인 필요', value: yn('확인 필요', false) }] }, { fields: [{ label: '거부 지시자', value: yn('거부 지시자', false) }] },
        ]} /> },
        { title: '공급업체 확인', bare: true, content: (
          <FTable section title="공급업체 확인" count={0} rowKey={String} rows={[] as number[]} columns={['순번', '확정 범주', '시작일', '종료일', '서비스 이행자', '납품일', '시간', '수량', '예상 금액', '확인'].map((l) => ({ key: l, label: l, align: /수량|금액/.test(l) ? 'right' as const : undefined, render: () => '' }))} />
        ) },
        { title: '노트', content: <Notes editable={editable} types={ITEM_NOTE_TYPES} /> },
        editable ? attachments : attachmentsDisplay,
        ...(mode === 'create' ? [] : [{ title: '프로세스 흐름', content: <ProcessFlow nodes={[{ lane: '오더', icon: 'activity-items', id: `구매 오더 ${s.numbers.poNumber}/00010`, text: st.text, open: !released, lines: [`생성일: ${fmtDate(s.poCreatedAt ?? todayIso(), df)}`, `공급업체: ${c.supplierNumber}`] }]} /> }]),
      ]}
    />
  );

  const main = (
    <ObjectPage key={`po-${mode}`}
      icon="cart" noShare={mode === 'create'}
      title={mode === 'create' ? <span className="f-title light sm">{poTitle}</span> : poTitle} subtitle={mode === 'create' ? undefined : '표준 PO'}
      actions={mode === 'create' ? ['약정 조회', '상태 세부사항', '변경 로그 조회', '출력 미리보기'].map((l) => <FBtn key={l} disabled>{l}</FBtn>) : <>
        {mode === 'display' && <FBtn emph onClick={edit} disabled={s.poStatus === 'Invoiced'}>편집</FBtn>}
        <FBtn trans>복사</FBtn>
        <FBtn trans disabled>약정 조회</FBtn>
        <FBtn trans onClick={() => setDlg('status')}>상태 세부사항</FBtn>
        <FBtn trans onClick={() => setDlg('log')}>변경 로그 조회</FBtn>
        <FBtn trans onClick={() => setDlg('pdf')}>출력 미리보기</FBtn>
      </>}
      status={mode === 'create' ? undefined : <Status state={st.state} text={st.text} />}
      kpis={mode === 'create' ? undefined : [{ label: '구매 오더일', value: fmtDate(s.poCreatedAt ?? todayIso(), df) }, { label: '정가', value: fmtAmt(value, c.currency) }]}
      footer={footer}
      strip={mode === 'edit' && workflow && s.grDocs.length === 0 ? (
        <MessageStrip design="Information" hideCloseButton>
          가격·수량처럼 금액이 바뀌는 변경은 유연한 워크플로 재시작 조건에 따라 승인이 다시 요청됩니다. 납품일만 바꾸면 승인 상태가 유지됩니다.
        </MessageStrip>
      ) : stepMode === 'create' && s.poStatus !== 'None' ? (
        <MessageStrip design="Positive" hideCloseButton>
          구매 오더 {s.numbers.poNumber}{pc(s.numbers.poNumber, '이')} 저장되었습니다. {s.poStatus === 'Pending Approval' ? '구매 관리자의 승인 대기 중입니다.' : '공급업체에 발송되었습니다.'}
          {s.poFromPr && ` (구매 요청 ${s.numbers.prNumber} 참조)`}
        </MessageStrip>
      ) : undefined}
      sections={[
        { title: '일반 정보', content: <FormGrid groups={[
          { title: '기본 데이터', span: 2, fields: [
            { label: '구매 문서 유형', value: sel('구매 문서 유형', ['표준 PO (NB)', '프레임워크 오더 (FO)', '재고 운송 오더 (UB)']), help: 'docType', required: editable },
            { label: '통화', value: hv(`Euro (${c.currency})`, '통화'), required: editable },
            { label: '공급업체', value: editable ? <FVal label="공급업체" v={`${c.supplierName} (${c.supplierNumber})`} onHelp={() => (mode === 'create' ? setDlg('supplier') : showToast('저장된 구매 오더의 공급업체는 변경할 수 없습니다'))} /> : `${c.supplierName} (${c.supplierNumber})`, help: 'supplier', required: editable },
            { label: '언어 키', value: 'DE' },
          ] },
          { title: '조직', span: mode === 'create' ? 2 : 1, fields: [
            { label: '구매 그룹', value: hv(`Group ${c.purchasingGroup} (${c.purchasingGroup})`, '구매 그룹'), help: 'purchGroup', required: editable },
            { label: '회사 코드', value: hv(`${c.companyName} (${c.companyCode})`, '회사 코드'), help: 'companyCode', required: editable },
            { label: '구매 조직', value: hv(`Purch. Org. ${c.purchasingOrg} (${c.purchasingOrg})`, '구매 조직'), help: 'purchOrg', required: editable },
          ] },
          ...(mode === 'create' ? [] : [
          { title: '추가 정보', fields: [
            { label: '생성자', value: ROLE_USER.Purchaser.name },
            { label: '구매 오더일', value: fmtDate(s.poCreatedAt ?? todayIso(), df) },
            { label: '승인 상태', value: !workflow ? '자동 릴리스' : s.poStatus === 'None' ? '' : s.poStatus === 'Pending Approval' ? '승인 중' : s.poStatus === 'Rejected' ? '반려됨' : '승인됨' },
            { label: '승인자 이름', value: workflow && s.poStatus !== 'None' ? ROLE_USER['Purchasing Manager'].name : '' },
          ] }]),
        ]} /> },
        { title: '품목', bare: true, content: (
          <FTable section draft={editable} issue={issue} minRows={editable ? 6 : 4}
            title="품목" count={1} rowKey={() => '10'} rows={[1]} nav onRowClick={() => setItem(true)}
            toolbar={editable ? <><FBtn trans>문서에서 추가</FBtn>{['보류', '보류 해제', '복원', '삭제', '복사'].map((l) => <FBtn key={l} trans disabled>{l}</FBtn>)}<FBtn trans>생성</FBtn></> : undefined}
            columns={[
              { key: 'it', label: '품목', render: () => '10' },
              { key: 'cat', label: '항목 범주', render: () => (editable ? stop(sel('항목 범주', ['표준', '위탁', '외주 가공', '제3자'])) : '표준') },
              { key: 'mat', label: '자재', render: () => editable ? stop(<FEdit vh w={mode === 'create' ? 170 : 110} label="자재" init={c.materialNumber} />) : <FLink onClick={() => setItem(true)}>{c.materialNumber}</FLink> },
              { key: 'tx', label: '내역', render: () => (mode === 'create' ? stop(<FEdit w={210} label="내역" init={c.materialDescription} />) : c.materialDescription) },
              ...(mode === 'edit' ? [] : [{ key: 'mg', label: '자재 그룹', render: () => c.materialGroup }]),
              { key: 'pl', label: '플랜트', render: () => (editable ? stop(<FEdit vh w={78} label="플랜트" init={c.plant} />) : `${c.plantName} (${c.plant})`) },
              ...(mode === 'edit' ? [{ key: 'd', label: '납품일', render: () => stop(<FDate df={df} w={122} value={val.deliveryDate} onChange={(v) => upd({ deliveryDate: v })} />) }] : []),
              { key: 'q', label: '오더 수량', align: 'right' as const, render: () => qtyField(72) },
              { key: 'p', label: '오더 단가', align: 'right' as const, render: () => priceField(72) },
              { key: 'pu', label: '가격 단위', align: 'right' as const, render: () => (editable ? stop(<span className="f-pair"><FEdit w={50} align="right" label="가격 단위" init="1" />{unit(c.unit, '가격 단위의 단위')}</span>) : `1 ${c.unit}`) },
              { key: 'v', label: '순 오더 금액', align: 'right' as const, render: () => <>{fmtAmt(value, c.currency)}<Help k="netValue" /></> },
              ...(mode === 'display' ? [{ key: 'd', label: '납품일', render: () => fmtDate(val.deliveryDate, df) }] : []),
              { key: 's', label: '상태', render: () => (mode === 'create' ? '' : <Status state={st.state} text={st.text} />) },
            ]}
          />
        ) },
        { title: '제한 품목', bare: true, content: (
          <FTable section draft={editable} title="제한 품목" count={editable ? undefined : 0} rowKey={String} rows={[] as number[]}
            toolbar={editable ? <>{['보류', '보류 해제', '복원', '삭제'].map((l) => <FBtn key={l} trans disabled>{l}</FBtn>)}<FBtn trans>생성</FBtn></> : undefined}
            columns={['품목', '내역', '예상 금액', '전체 한도', '한도 계약', '한도 계약 품목', '계정 지정 범주', '제품 유형 그룹', '플랜트', '상태'].map((l) => ({ key: l, label: l, align: /금액|전체/.test(l) ? 'right' as const : undefined, render: () => '' }))} />
        ) },
        { title: '납품 및 송장', content: <FormGrid groups={[
          { fields: [
            { label: '지급 조건', value: editable ? <>{hv(c.paymentTerms, '지급 조건')}<button className="f-info-btn" aria-label="지급 조건 정보" onClick={() => showToast(`${c.paymentTerms}: ${payTermText(c.paymentTerms)}`)}><Icon name="information" /></button></> : `${payTermText(c.paymentTerms)} (${c.paymentTerms})`, help: 'paymentTerms' },
            ...['1일/백분율', '2일/백분율'].map((l, i) => ({ label: l, value: editable ? <>{ed(l, terms[i][0], 'right')}{ed(`${l} (%)`, terms[i][1], 'right')}</> : `${terms[i][0]} / ${terms[i][1]} %` })),
            { label: '일수(순액)', value: ed('일수(순액)', terms[2][0], 'right') } ] },
          { fields: [
            { label: '인코텀스 버전', value: sel('인코텀스 버전', ['버전 없음', 'Incoterms 2020', 'Incoterms 2010']) }, { label: '인코텀스', value: hv(`공장 인도 (${c.incoterms})`, '인코텀스'), help: 'incoterms' },
            { label: '인코텀스 장소 1', value: ed('인코텀스 장소 1', 'VENDOR') }, { label: '인코텀스 장소 2', value: ed('인코텀스 장소 2') } ] },
          { fields: [
            { label: '송장 발행처', value: hv(`${c.supplierName} (${c.supplierNumber})`, '송장 발행처') }, { label: '환율', value: ed('환율', '1.00000', 'right') },
            { label: '고정 환율', value: editable ? <input type="checkbox" className="f-checkbox" aria-label="고정 환율" /> : '아니오' } ] },
          { fields: [{ label: 'INTRASTAT 관련', value: '아니오' }, { label: 'INTRASTAT 제외', value: '아니오' }] },
        ]} /> },
        { title: '공급업체 연락처 데이터', content: <FormGrid groups={[
          { title: '공급업체 주소', fields: [{ label: '전체 이름', value: ed('전체 이름', c.supplierName) }, { label: '도로 주소', value: ed('도로 주소', 'Hauptstraße') }, { label: '번지', value: ed('번지', '12') }] },
          { title: '\u00a0', fields: [{ label: '우편번호', value: ed('우편번호', sup.zip) }, { label: '도시', value: ed('도시', c.supplierCity) }, { label: '국가/지역 키', value: hv('DE', '국가/지역 키') }, { label: '지역', value: hv(sup.region, '지역') }] },
          { title: '\u00a0', fields: [{ label: '전화번호', value: ed('전화번호', '+49 30 1234 5600') }, { label: '팩스번호', value: ed('팩스번호', '+49 30 1234 5699') }, { label: '전자메일 주소', value: ed('전자메일 주소', 'orders@supplier.example') }] },
          { title: '담당자', fields: [{ label: '영업 사원', value: ed('영업 사원', 'Anna Schmidt') }, { label: '공급업체 전화', value: ed('공급업체 전화', '+49 30 1234 5610') }, { label: '귀사 조회처', value: ed('귀사 조회처') }, { label: '당사 조회처', value: ed('당사 조회처') }] },
        ]} /> },
        { title: '제품 규제 준수', content: <FormGroup title="규제 준수 상태" fields={['제품 규제 준수 공급업체 점검 상태', '제품 시장성 상태', '위험물 상태', '안전 데이터 시트 상태'].map((label) => ({ label, value: 'OK - 관련 없음' }))} /> },
        { title: '노트', content: <Notes editable={editable} text="모든 납품서와 송장에 구매 오더 번호를 기재해 주십시오." /> },
        ...(mode === 'create' ? [] : [{ title: '출력 관리', bare: true, content: (
          <FTable section title="출력 항목" count={1} minRows={2} rowKey={() => 'o'} rows={[1]} toolbar={<FBtn trans disabled>출력 발송</FBtn>} columns={[
            { key: 'i', label: '항목 ID', render: () => '1' },
            { key: 's', label: '상태', render: () => released ? <Status state="Positive" text="완료됨 (4)" /> : <Status state="None" text="준비 중 (1)" /> },
            { key: 'dt', label: '디스패치 시간', render: () => '즉시 (1)' },
            { key: 't', label: '출력 유형', render: () => 'PURCHASE_ORDER' },
            { key: 'ro', label: '역할', render: () => 'LF' },
            { key: 'r', label: '수신자', render: () => c.supplierNumber },
            { key: 'c', label: '채널', render: () => '이메일' },
            { key: 'l', label: '서식 언어', render: () => 'DE' },
            { key: 'f', label: '서식 템플릿', render: () => 'MM_PUR_PURCHASE_ORDER' },
            { key: 'a', label: '조회', render: () => <FLink onClick={() => setDlg('pdf')}>문서 표시</FLink> },
          ]} />
        ) }]),
        attachments,
      ]}
    />
  );

  return (
    <FioriShell title={item ? '구매 오더 품목' : '구매 오더'} role={step.role} onBack={item ? () => setItem(false) : undefined}>
      {item ? itemPage : main}
      <PdfDialog open={dlg === 'pdf'} onClose={() => setDlg('')} title={`구매 오더 ${s.numbers.poNumber}`}><PoPrintDoc /></PdfDialog>
      {dlg === 'supplier' && (
        <ValueHelp label="공급업체" onClose={() => setDlg('')} rowKey={(x) => x.no} rows={[...SUPPLIERS.filter((x) => x.no !== ownSupplier.no), ownSupplier].sort((a, b) => a.no.localeCompare(b.no))}
          onPick={(x) => s.setConfig({ supplierNumber: x.no, supplierName: x.name, supplierCity: x.city })}
          columns={[
            { key: 'n', label: '공급업체', render: (x) => x.no }, { key: 'o', label: '구매 조직', render: () => c.purchasingOrg }, { key: 't', label: '공급업체의 이름', render: (x) => x.name },
            { key: 'l', label: '국가/지역 키', render: () => 'DE' }, { key: 'c', label: '도시', render: (x) => x.city }, { key: 'z', label: '우편번호', render: (x) => x.zip }, { key: 'r', label: '지역', render: (x) => x.region },
          ]} />
      )}
      <Dialog open={dlg === 'status'} headerText="상태 세부사항" onClose={() => setDlg('')} className="f-dialog" style={{ width: '760px' }}
        footer={<div className="f-dialog-footer"><FBtn onClick={() => setDlg('')}>닫기</FBtn></div>}>
        {!workflow ? <p className="f-muted">유연한 워크플로 비활성 – 자동 릴리스</p> : (
          <FTable resp rowKey={(r) => r.n} rows={[
            { n: '1', st: '구매 오더 릴리스', status: s.poStatus === 'Pending Approval' ? '진행 중' : s.poStatus === 'Rejected' ? '반려됨' : '완료됨', note: s.poStatus === 'Rejected' ? s.rejectReason : s.approvalNote },
          ]} columns={[
            { key: 'n', label: '단계', render: (r) => r.n },
            { key: 'st', label: '단계 이름', render: (r) => r.st },
            { key: 'rec', label: '승인자', render: () => ROLE_USER['Purchasing Manager'].name },
            { key: 's', label: '상태', render: (r) => <Status state={r.status === '완료됨' ? 'Positive' : r.status === '반려됨' ? 'Negative' : 'Critical'} text={r.status} /> },
            { key: 'c', label: '의견', render: (r) => r.note || '–' },
          ]} />
        )}
      </Dialog>
      <Dialog open={dlg === 'log'} headerText="변경 로그" onClose={() => setDlg('')} className="f-dialog" style={{ width: '820px' }}
        footer={<div className="f-dialog-footer"><FBtn onClick={() => setDlg('')}>닫기</FBtn></div>}>
        <FTable rowKey={(r) => r.at + r.field} rows={s.changeLog} empty="변경 내역이 없습니다." columns={[
          { key: 'f', label: '변경된 필드', render: (r) => r.field },
          { key: 'o', label: '이전 값', render: (r) => <span className="f-old">{r.oldValue}</span> },
          { key: 'n', label: '새 값', render: (r) => <b>{r.newValue}</b> },
          { key: 'u', label: '변경자', render: (r) => r.user },
          { key: 'a', label: '변경 일시', render: (r) => `${fmtDate(r.at, df)} ${r.at.slice(11, 19)}` },
        ]} />
      </Dialog>
    </FioriShell>
  );
}

/* ------------------------------------------------------------------ SAP GUI ME21N/ME22N/ME23N */
const PAY = (t: string): [string, string, string, string, string] => ({ '0001': ['0', '0.000', '', '', '0'], '0002': ['14', '2.000', '', '', '30'], '0003': ['14', '3.000', '30', '2.000', '45'] } as Record<string, [string, string, string, string, string]>)[t] ?? ['', '', '', '', ''];

function GuiPo({ step, mode }: StepProps & { mode: Mode }) {
  const s = useDemo();
  const c = s.config;
  const df = c.dateFormat;
  const [hdrTab, setHdrTab] = useState('납품/송장');
  const [itTab, setItTab] = useState(mode === 'create' ? '자재 데이터' : '납품 일정');
  const [draft, setDraft] = useSharedState<Draft>(`chg:${s.numbers.poNumber}:${s.changeLog.length}`, changeDraft(c, s.changeLog.length === 0));
  const [text, setText] = useSharedState('po:text', '모든 납품서와 송장에 구매 오더 번호를 기재해 주십시오.');
  const [pdf, setPdf] = useState(false);
  const created = s.poStatus !== 'None';
  const editable = mode === 'edit' || (mode === 'create' && !created);
  const v = mode === 'edit' ? draft : { quantity: c.quantity, netPrice: c.netPrice, deliveryDate: c.deliveryDate };
  const upd = (p: Partial<Draft>) => (mode === 'edit' ? setDraft({ ...draft, ...p }) : s.setConfig(p));
  const num = (x: string) => Number(x.replace(/,/g, '')) || 0;
  const gr = s.grDocs.reduce((a, d) => a + d.qty, 0);
  const inv = s.invoice?.qty ?? 0;
  const value = v.quantity * v.netPrice;
  const workflow = s.optionalEnabled['approve-po'];
  const title = created ? `표준 PO ${s.numbers.poNumber}(${ROLE_USER.Purchaser.userId}에 의해 생성)` : '구매 오더 생성';
  const save = () => (mode === 'edit' ? s.changePO({ quantity: draft.quantity, netPrice: draft.netPrice, deliveryDate: draft.deliveryDate }) : s.createPO());
  const pay = PAY(c.paymentTerms);
  const O = editable;
  const days = (d: string, pct?: string) => (
    <div className="g-field"><label style={{ width: 110 }}>지급 기간</label><input className={`g-input g-mono ${O ? 'g-open' : 'g-ro'}`} style={{ width: 32 }} value={d} readOnly aria-label="지급 기간 일수" /><span className="g-suffix">{pct === undefined ? '일수(정액)' : '일수'}</span>
      {pct !== undefined && <><input className={`g-input g-mono ${O ? 'g-open' : 'g-ro'}`} style={{ width: 56, marginLeft: 22 }} value={pct} readOnly aria-label="할인율" /><span className="g-suffix">%</span></>}</div>
  );
  const stat = (l: string, q: string, a: number, u = c.unit) => <tr><td>{l}</td><td className="g-mono">{q}</td><td style={{ textAlign: 'left' }}>{u}</td><td className="g-mono">{fmtNum(a)}</td><td style={{ textAlign: 'left' }}>{c.currency}</td></tr>;

  return (
    <GuiWindow title={title} tcode={step.tcode} role={step.role} onSave={editable ? save : undefined}
      menus={{ '구매 오더(P)': [['생성'], ['기타 구매 오더'], ['보류'], ['인쇄 미리보기', () => setPdf(true)], ['종료']] }}
      appToolbar={<>
        <GBtn>문서 개요 설정</GBtn><span className="g-sep" /><GBtn icon={G.create} title="생성" />{created && <GBtn icon={G.change} title="조회/변경" />}<GBtn icon={G.copy} title="기타 구매 오더" /><span className="g-sep" />
        {O ? <><GBtn>보류</GBtn><GBtn icon={G.holdTree} title="점검" /></> : <GBtn>메시지</GBtn>}<span className="g-sep" /><GBtn icon={G.info} title="도움말" /><GBtn>개인 설정</GBtn><span className="g-sep" />
        <GBtn>템플릿으로 저장</GBtn>{O && <GBtn>템플릿에서 로드</GBtn>}<GBtn>{O ? '변환 유형 설정' : '기준 값'}</GBtn>
      </>}>
      <div className="g-pad">
        <DocTypeLine type="표준 PO" number={created ? s.numbers.poNumber : ''} open={O}>
          <GField label="공급업체" open={O} value={`${c.supplierNumber} ${c.supplierName}`} w={222} lw={90} help="supplier" />
          <GField label="증빙일" open={O} value={fmtDate(s.poCreatedAt ?? todayIso(), df)} w={84} lw={76} />
        </DocTypeLine>
        <GSect name="헤더">
          <GTabs tabs={['납품/송장', '조건', '텍스트', '주소', '통신', '파트너', '추가 데이터', '조직 데이터', '상태', '지급 처리', '인코텀스', ...(workflow ? ['가변 워크플로우'] : [])]} active={hdrTab} onChange={setHdrTab}>
            {hdrTab === '납품/송장' && <div className="g-cols">
              <div><GField label="지급 조건" open={O} value={c.paymentTerms} w={42} lw={110} help="paymentTerms" />{days(pay[0], pay[1])}{days(pay[2], pay[3])}{days(pay[4])}</div>
              <div><GField label="통화" open={O} value={c.currency} w={48} lw={110} /><div className="g-field"><GField label="환율" open={O} value="1.00000" w={104} lw={110} align="right" /><span style={{ marginLeft: 16 }}><GCheck label="고정 환율" checked={false} open={O} /></span></div><div style={{ paddingLeft: 230 }}><GCheck label="GR 메시지" checked={false} open={O} /></div></div>
            </div>}
            {hdrTab === '조건' && <>
              <div className="g-row"><GField label="정가" value={fmtNum(value)} w={120} lw={60} align="right" suffix={c.currency} calc help="netValue" /><GBtn>조건 레코드</GBtn><GBtn>활성화</GBtn><GBtn icon={G.refresh}>갱신</GBtn></div>
              <GTable minRows={4} rows={['할인 포함 정가', '세금 포함 정가', '실제 가격']} rowKey={(r) => r} columns={[
                { key: 'b', label: '비.', w: 20, render: () => '' }, { key: 'k', label: '유형', w: 40, render: () => '' }, { key: 't', label: '내역', w: 150, render: (r) => r },
                { key: 'a', label: '금액', w: 100, align: 'right', render: () => fmtNum(value / (v.quantity || 1)) }, { key: 'c', label: '통화', w: 36, render: () => c.currency }, { key: 'p', label: '/', w: 30, align: 'right', render: () => '1' }, { key: 'u', label: 'UoM', w: 34, render: () => c.unit },
                { key: 'v', label: '조건 값', w: 110, align: 'right', render: () => fmtNum(value) }, { key: 'cc', label: '통화', w: 36, render: () => c.currency }, { key: 's', label: '상태', w: 34, render: () => '' }, { key: 'n', label: '통계', w: 34, render: () => '' },
              ]} />
            </>}
            {hdrTab === '텍스트' && <GEditor types={['헤더 텍스트', '헤더 노트', '가격결정 유형', '마감 기한', '납품 조건']} text={text} onChange={O ? setText : undefined} />}
            {hdrTab === '주소' && <div className="g-cols"><div><GField label="도로 주소/번지" open={O} value="Hauptstraße 12" w={220} lw={110} /><GField label="우편번호/시" open={O} value={`10115 ${c.supplierCity}`} w={180} lw={110} /><GField label="국가/지역" open={O} value="DE" w={36} lw={110} suffix="독일" /></div>
              <div><GField label="전화" open={O} value="+49 30 1234 5600" w={150} lw={70} /><GField label="팩스" open={O} value="+49 30 1234 5699" w={150} lw={70} /><GBtn icon={G.mail}>주소 세부사항</GBtn></div></div>}
            {hdrTab === '통신' && <div className="g-cols"><div><GField label="영업 사원" open={O} value="Anna Schmidt" w={180} lw={110} /><GField label="전화" open={O} value="+49 30 1234 5600" w={130} lw={110} /><GField label="언어" open={O} value="DE" w={28} lw={110} /></div><div><GField label="귀사 조회처" open={O} value="" w={110} lw={90} /><GField label="당사 조회처" open={O} value="" w={110} lw={90} /></div></div>}
            {hdrTab === '파트너' && <GTable edit={O} minRows={5} rows={[['VN', '공급업체'], ['OA', '주문 주소'], ['PI', '송장 발행처']]} rowKey={(r) => r[0]} columns={[{ key: 'f', label: '기능', w: 36, render: (r) => r[0] }, { key: 'n', label: '이름', w: 110, render: (r) => r[1] }, { key: 'no', label: '번호', w: 90, render: () => c.supplierNumber }, { key: 'nm', label: '이름', w: 200, render: () => c.supplierName }, { key: 'd', label: 'D', w: 20, render: () => '' }]} />}
            {hdrTab === '추가 데이터' && <div className="g-cols"><div><GField label="유효 기간 시작" open={O} value="" w={84} lw={110} /><GField label="견적" open={O} value="" w={96} lw={110} /><GField label="일괄 번호" open={O} value="" w={96} lw={110} /></div><div><GField label="유효 기간 종료" open={O} value="" w={84} lw={110} /><GField label="견적일" open={O} value="" w={84} lw={110} /></div></div>}
            {hdrTab === '조직 데이터' && <><GField label="구매 조직" open={O} value={c.purchasingOrg} w={42} lw={110} suffix={`Purch. Org. ${c.purchasingOrg}`} help="purchOrg" /><GField label="구매 그룹" open={O} value={c.purchasingGroup} w={34} lw={110} suffix={`Group ${c.purchasingGroup}`} help="purchGroup" /><GField label="회사 코드" open={O} value={c.companyCode} w={42} lw={110} suffix={c.companyName} help="companyCode" /></>}
            {hdrTab === '상태' && <div className="g-row" style={{ alignItems: 'flex-start', gap: 50 }}>
              <div>{([[G.mail, !created ? '아직 보내지 않음' : s.poStatus === 'Pending Approval' ? '릴리스 대기' : '보냄'], [G.truck, gr === 0 ? '납품되지 않음' : gr >= c.quantity ? '완전 납품됨' : '부분 납품됨'], [G.document, inv === 0 ? '미청구' : '청구됨']] as const).map(([i, t]) => <div key={t} className="g-field" style={{ gap: 8 }}><span className="g-tree-icon">{i}</span>{t}</div>)}</div>
              <table className="g-amts"><tbody>{stat('주문', fmtQty(v.quantity), value)}{stat('납품', fmtQty(gr), gr * c.netPrice)}{stat('납품예정', fmtQty(Math.max(0, v.quantity - gr)), Math.max(0, v.quantity - gr) * v.netPrice)}{stat('송장 처리', fmtQty(inv), s.invoice?.amount ?? 0)}{stat('선금', '', 0, '')}</tbody></table>
            </div>}
            {hdrTab === '지급 처리' && <><GField label="보증금" value="적용 불가능" w={120} lw={110} /><GField label="선금 범주" open={O} value="" w={40} lw={110} /></>}
            {hdrTab === '인코텀스' && <><GField label="인코텀스" open={O} value={c.incoterms} w={38} lw={120} help="incoterms" /><GField label="인코텀스 장소 1" open={O} value="VENDOR" w={240} lw={120} /></>}
            {hdrTab === '가변 워크플로우' && <GTable minRows={3} rows={created ? [1] : []} rowKey={String} columns={[{ key: 's', label: '단계', w: 190, render: () => '구매 오더 릴리스' }, { key: 'a', label: '승인자', w: 150, render: () => ROLE_USER['Purchasing Manager'].name }, { key: 't', label: '상태', w: 90, render: () => (s.poStatus === 'Pending Approval' ? '진행 중' : s.poStatus === 'Rejected' ? '반려됨' : '완료됨') }]} />}
          </GTabs>
        </GSect>

        <GSect name="품목 개요">
          <GTable edit={O} minRows={8} rows={[1]} rowKey={() => '10'}
            columns={[
              { key: 's', label: '상.', btn: true, render: () => '' },
              { key: 'i', label: '품목', w: 36, render: () => '10' }, { key: 'a', label: 'A', w: 16, render: () => '' }, { key: 'c', label: 'I', w: 16, render: () => '' },
              { key: 'x', label: G.treeCfg, btn: true, render: () => '' },
              { key: 'm', label: '자재', w: 100, render: () => c.materialNumber },
              { key: 't', label: '내역', w: 190, render: () => c.materialDescription },
              { key: 'q', label: 'PO 수량', w: 80, align: 'right', render: () => O ? <input className="g-cell-input r g-mono" aria-label="PO 수량" value={v.quantity} onChange={(e) => upd({ quantity: num(e.target.value) })} /> : fmtQty(v.quantity) },
              { key: 'u', label: 'OUn', w: 28, render: () => c.unit }, { key: 'cd', label: 'C', w: 12, render: () => 'D' },
              { key: 'd', label: '납품일', w: 100, render: () => O ? <GDate df={df} value={v.deliveryDate} onChange={(d) => upd({ deliveryDate: d })} /> : fmtDate(v.deliveryDate, df) },
              { key: 'p', label: '단가', w: 90, align: 'right', render: () => O ? <input className="g-cell-input r g-mono" aria-label="단가" value={v.netPrice} onChange={(e) => upd({ netPrice: num(e.target.value) })} /> : fmtNum(v.netPrice) },
              { key: 'cu', label: '통화', w: 34, render: () => c.currency }, { key: 'pe', label: 'Per', w: 30, render: () => '1' }, { key: 'op', label: 'OPU', w: 26, render: () => c.unit },
              { key: 'mg', label: '자재 그룹', w: 80, render: () => c.materialGroup }, { key: 'pl', label: '플랜트', w: 110, render: () => c.plantName }, { key: 'sl', label: '저장 위치', w: 80, render: () => c.storageLocation },
            ]} />
          <div className="g-icons"><GIcons items={ITEM_TOOLS(!O)} /><span className="g-gap" />{O && <GBtn>기본값</GBtn>}<GBtn disabled={!O}>추가 계획</GBtn><span className="g-gap" /><GIcons items={[['price', '가격결정 세부사항'], null, ['docGo', '구매 오더 이력']]} /></div>
        </GSect>

        <GSect name="품목 상세" closed={<ItemPicker items={[{ item: '10', text: `${c.materialNumber} , ${c.materialDescription}` }]} value="10" onChange={() => undefined} />}>
          <ItemPicker items={[{ item: '10', text: `${c.materialNumber} , ${c.materialDescription}` }]} value="10" onChange={() => undefined} />
          <GTabs tabs={['자재 데이터', '수량/중량', '납품 일정', '납품', '송장', '조건', '계정 지정', ...(created ? ['구매 오더 이력'] : []), '텍스트', '납품처 주소', '확정', '조건 관리']} active={itTab} onChange={setItTab}>
            {itTab === '자재 데이터' && <div className="g-cols">
              <div><div className="g-field"><GField label="자재 그룹" open={O} value={c.materialGroup} w={80} lw={130} /><span style={{ marginLeft: 16 }}><GCheck label="IUID-Relevant" checked={false} /></span></div><GField label="공급업체 자재번호" open={O} value="" w={200} lw={130} /><GField label="공급업체 하위범위" open={O} value="" w={56} lw={130} /><GField label="배치" open={O} value="" w={88} lw={130} /></div>
              <div><GField label="개정 레벨" open={O} value="" w={24} lw={110} /><GField label="EAN/UPC" open={O} value="" w={150} lw={110} /><GField label="공급업체 배치" open={O} value="" w={126} lw={110} /><GField label="제품 유형 그룹" open={O} value="" w={24} lw={110} /><GCheck label="정보 업데이트" checked open={O} /></div>
            </div>}
            {itTab === '수량/중량' && <div className="g-cols"><div><GField label="PO 수량" value={fmtQty(v.quantity)} w={110} lw={130} align="right" suffix={c.unit} /><GField label="오더 단위 → 오더 가격 단위" value="1" w={40} lw={170} suffix={`${c.unit} <-> 1 ${c.unit}`} /></div><div><GField label="정미 중량" value="" w={90} lw={90} suffix="KG" /><GField label="총중량" value="" w={90} lw={90} suffix="KG" /></div></div>}
            {itTab === '납품 일정' && <GTable edit={O} minRows={4} rows={[1]} rowKey={() => '1'} columns={[
              { key: 's', label: '납..', w: 26, render: () => '1' }, { key: 'c', label: 'C', w: 14, render: () => 'D' }, { key: 'd', label: '납품일', w: 84, render: () => fmtDate(v.deliveryDate, df) }, { key: 'q', label: '일정 수량', w: 90, align: 'right', render: () => fmtQty(v.quantity) },
              { key: 't', label: '시간', w: 50, render: () => '' }, { key: 'r', label: '통계상 납품일', w: 90, render: () => fmtDate(c.deliveryDate, df) }, { key: 'g', label: '입고 수량', w: 90, align: 'right', render: () => fmtQty(gr) },
              { key: 'pr', label: '구매 요청', w: 80, render: () => (s.poFromPr ? s.numbers.prNumber : '') }, { key: 'pi', label: '요청 품목', w: 50, render: () => (s.poFromPr ? '10' : '') }, { key: 'o', label: '미결 수량', w: 90, align: 'right', render: () => fmtQty(Math.max(0, v.quantity - gr)) },
            ]} />}
            {itTab === '납품' && <div className="g-cols"><div><GField label="초과납품 허용치" open={O} value="10.0" w={40} lw={130} suffix="%" /><GField label="부족납품 허용치" open={O} value="10.0" w={40} lw={130} suffix="%" /><GCheck label="무제한" checked={false} open={O} /><GField label="재고 유형" open={O} value="가용 재고" w={110} lw={130} /></div>
              <div><div><GCheck label="입고" checked open={O} /></div><div><GCheck label="비평가 입고" checked={false} open={O} /></div><div><GCheck label="납품 완료" checked={gr >= c.quantity && gr > 0} open={O} /></div></div></div>}
            {itTab === '송장' && <div className="g-cols"><div><div><GCheck label="송장 수령" checked open={O} /></div><div><GCheck label="최종 송장" checked={s.invoiceStatus === 'Posted'} open={O} /></div><div><GCheck label="입고 기준 송장 검증" checked open={O} /></div></div><div><GField label="세금 코드" open={O} value={c.taxCode} w={28} lw={90} help="taxCode" suffix="0% 매입 부가가치세" /></div></div>}
            {itTab === '조건' && <><div className="g-row" style={{ marginBottom: 6 }}><GField label="수량" value={fmtQty(v.quantity)} w={90} lw={50} align="right" suffix={c.unit} /><GField label="정가" value={fmtNum(value)} w={110} lw={50} align="right" suffix={c.currency} calc /></div>
              <GTable minRows={4} rows={[{ k: 'PPR0', t: '총 가격', a: v.netPrice }, { k: '', t: '할인 포함 정가', a: v.netPrice }, { k: 'NAVS', t: '공제 불가 매입세', a: 0 }]} rowKey={(r) => r.k + r.t} columns={[
                { key: 'b', label: '비.', w: 20, render: (r) => (r.k ? <span className="g-led" style={{ background: '#3fae2a' }} /> : '') }, { key: 'k', label: '유형', w: 44, render: (r) => r.k }, { key: 't', label: '내역', w: 150, render: (r) => r.t }, { key: 'a', label: '금액', w: 90, align: 'right', render: (r) => fmtNum(r.a) }, { key: 'c', label: '통화', w: 36, render: () => c.currency }, { key: 'p', label: '/', w: 26, align: 'right', render: () => '1' }, { key: 'u', label: 'UoM', w: 34, render: () => c.unit }, { key: 'v', label: '조건 값', w: 110, align: 'right', render: (r) => fmtNum(v.quantity * r.a) }, { key: 'cc', label: '통화', w: 36, render: () => c.currency },
              ]} /></>}
            {itTab === '계정 지정' && <GField label="계정 지정 범주" value="" w={40} lw={110} suffix="재고 품목 – 계정 지정 없음" />}
            {itTab === '구매 오더 이력' && <GTable alv rows={[...s.grDocs.map((d) => ({ s: 'WE', mv: '101', no: d.docNo, d: d.postingDate, q: d.qty, a: d.qty * c.netPrice })), ...(s.invoice ? [{ s: 'RE-L', mv: '', no: s.numbers.invoiceDocNumber, d: s.invoice.postingDate, q: s.invoice.qty, a: s.invoice.amount }] : [])]} rowKey={(r) => r.no} columns={[
              { key: 's', label: '단축텍스트', w: 60, render: (r) => r.s }, { key: 'm', label: 'MvT', w: 34, render: (r) => r.mv }, { key: 'd', label: '자재 문서', w: 90, render: (r) => r.no }, { key: 'i', label: '품목', w: 34, render: () => '1' }, { key: 'p', label: '전기일', w: 84, render: (r) => fmtDate(r.d, df) }, { key: 'q', label: 'Σ 수량', w: 80, align: 'right', render: (r) => fmtQty(r.q) }, { key: 'u', label: 'OUn', w: 30, render: () => c.unit }, { key: 'a', label: 'Σ 금액(현지 통화)', w: 110, align: 'right', render: (r) => fmtNum(r.a) }, { key: 'c', label: '통화', w: 36, render: () => c.currency },
            ]} />}
            {itTab === '텍스트' && <GEditor types={['품목 텍스트', '정보 레코드 PO 텍스트', '자재 PO 텍스트', '납품 텍스트', '정보 레코드 노트']} text="" onChange={O ? () => undefined : undefined} />}
            {itTab === '납품처 주소' && <div><GField label="이름" value={c.plantName} w={260} lw={110} /><GField label="우편번호/시" value="69190 Walldorf" w={200} lw={110} /><GField label="국가/지역" value="DE" w={36} lw={110} /></div>}
            {itTab === '확정' && <GField label="확정 관리" open={O} value="" w={40} lw={110} />}
            {itTab === '조건 관리' && <GField label="인쇄가격" open={O} value="X" w={20} lw={110} />}
          </GTabs>
        </GSect>
      </div>
      <PdfDialog open={pdf} onClose={() => setPdf(false)} title={`구매 오더 ${s.numbers.poNumber}`}><PoPrintDoc /></PdfDialog>
    </GuiWindow>
  );
}

/* ------------------------------------------------------------------ step exports */
export function CreatePOFiori({ step }: StepProps) {
  const created = useDemo((s) => s.poStatus !== 'None');
  return <FioriPo step={step} mode={created ? 'display' : 'create'} key={String(created)} />;
}
export const CreatePOGui = ({ step }: StepProps) => <GuiPo step={step} mode="create" />;

export const PreviewPOFiori = ({ step }: StepProps) => <FioriPo step={step} mode="display" />;
export const PreviewPOGui = ({ step }: StepProps) => <GuiPo step={step} mode="display" />;

export const ChangePOFiori = ({ step }: StepProps) => <FioriPo step={step} mode="edit" />;
export const ChangePOGui = ({ step }: StepProps) => <GuiPo step={step} mode="edit" />;
