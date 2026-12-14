/**
 * Material Documents Overview (F1077), shared by
 *  Phase 8 Preview Goods Receipt Slip and Label (MB90)  BPD 4.1.10
 *  Phase 9 Check Goods Receipt Details (MB03)            BPD 4.1.11
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '@ui5/webcomponents-react';
import { useDemo, GrDoc, DemoConfig } from '../store';
import { addDays, fiscalYear, fmtDate, fmtQty, todayIso } from '../format';
import { FilterBar, FioriShell, FLink, FTable, FVal, NameId, outOfScope, type FlowNode } from '../components/fiori/Fiori';
import { MatDocPage } from '../components/fiori/Documents';
import { FiDocument, MigoScreen, OutputScreen } from '../components/gui/Transactions';
import { PdfDialog } from './PurchaseOrder';
import type { StepProps } from './types';

type Focus = 'slip' | 'detail';

const OTHER_DOCS = (c: DemoConfig) => [
  { docNo: '5000003921', mvt: '101', text: 'GR goods receipt', material: 'TG0012', qty: 120, date: addDays(todayIso(), -4), user: 'WAREHOUSE_CLERK', mine: false },
  { docNo: '5000003874', mvt: '201', text: 'GI for cost center', material: c.materialNumber, qty: 5, date: addDays(todayIso(), -9), user: 'INVENTORY_MANAGER', mine: false },
];

/** Accounting lines created by a GR (101): inventory debit vs. GR/IR credit. */
const fiLines = (c: DemoConfig, d: GrDoc) => {
  const amt = d.qty * c.netPrice;
  return [
    { n: '1', key: '89', acc: c.glInventory, text: 'Inventory - Trading Goods', dc: '차변' as const, amt },
    { n: '2', key: '96', acc: c.glGrir, text: 'GR/IR Clearing - Purchased Goods', dc: '대변' as const, amt: -amt },
  ];
};

export function GrSlip({ d }: { d: GrDoc }) {
  const s = useDemo();
  const c = s.config;
  const df = c.dateFormat;
  return (
    <div className="pdf-page">
      <div className="pdf-head">
        <div><div className="pdf-company">{c.companyName}</div><div className="pdf-small">Plant {c.plant} {c.plantName}</div></div>
        <div className="pdf-doc-title">입고 전표<br /><span>Goods Receipt Slip</span></div>
      </div>
      <div className="pdf-cols">
        <div className="pdf-box"><div className="pdf-grid">
          <span>자재 문서</span><b>{d.docNo} / {fiscalYear()}</b>
          <span>전기일</span><b>{fmtDate(d.postingDate, df)}</b>
          <span>납품서</span><b>{d.deliveryNote}</b>
        </div></div>
        <div className="pdf-box"><div className="pdf-grid">
          <span>구매 오더</span><b>{s.numbers.poNumber} / 00010</b>
          <span>공급업체</span><b>{c.supplierNumber} {c.supplierName}</b>
          <span>이동 유형</span><b>101 GR goods receipt</b>
        </div></div>
      </div>
      <table className="pdf-table" style={{ marginTop: 16 }}>
        <thead><tr><th>자재</th><th>내역</th><th>저장 장소</th><th className="r">수량</th><th>단위</th></tr></thead>
        <tbody><tr><td>{c.materialNumber}</td><td>{c.materialDescription}</td><td>{d.sloc}</td><td className="r">{fmtQty(d.qty)}</td><td>{c.unit}</td></tr></tbody>
      </table>
      <div className="pdf-sign"><div>수령인 서명</div><div>품질 확인</div></div>
    </div>
  );
}

function GrLabel({ d }: { d: GrDoc }) {
  const c = useDemo((s) => s.config);
  return (
    <div className="pdf-label-sheet">
      <div className="pdf-gr-label">
        <div className="pdf-small">GOODS RECEIPT LABEL</div>
        <div className="pdf-label-mat">{c.materialNumber}</div>
        <div>{c.materialDescription}</div>
        <div className="pdf-barcode">{Array.from({ length: 46 }).map((_, i) => <i key={i} style={{ width: (i * 7) % 3 + 1 }} />)}</div>
        <div className="pdf-grid"><span>수량</span><b>{fmtQty(d.qty)} {c.unit}</b><span>저장 장소</span><b>{c.plant} / {d.sloc}</b><span>자재 문서</span><b>{d.docNo}</b></div>
      </div>
    </div>
  );
}

export function MatDocFiori({ step }: StepProps) {
  const s = useDemo();
  const c = s.config;
  const df = c.dateFormat;
  const nav = useNavigate();
  const [open, setOpen] = useState<string | null>(s.grDocs.length ? s.grDocs[s.grDocs.length - 1].docNo : null);
  const [pdf, setPdf] = useState<'slip' | 'label' | null>(null);
  const doc = s.grDocs.find((d) => d.docNo === open);

  const listRows = [
    ...s.grDocs.map((d) => ({ docNo: d.docNo, mvt: '101', text: 'GR goods receipt', material: c.materialNumber, qty: d.qty, date: d.postingDate, user: 'WAREHOUSE_CLERK', mine: true, name: c.materialDescription, sloc: d.sloc })),
    ...OTHER_DOCS(c).map((d) => ({ ...d, name: d.material === c.materialNumber ? c.materialDescription : 'Trading Good 0012,PD,Regular Proc.', sloc: c.storageLocation })),
  ];

  if (!doc) {
    return (
      <FioriShell title="자재 문서 개요" role={step.role}>
        <FilterBar fields={[
          { label: '재고 변경', value: <select className="f-select" aria-label="재고 변경"><option>모두</option><option>증가</option><option>감소</option></select> },
          { label: '플랜트', value: <FVal v={<span className="f-token">={c.plant} <Icon name="decline" /></span>} /> }, { label: '저장 위치', value: <FVal v="" /> }, { label: '재고 유형', value: <FVal v="" /> }, { label: '자재 문서', value: <FVal v="" /> },
          { label: '자재 문서 연도', value: <FVal v={<span className="f-token">={fiscalYear()} <Icon name="decline" /></span>} /> },
          { label: '자재', value: <FVal v="" /> }, { label: '전기일', value: <FVal v="" icon="appointment-2" /> }, { label: '증빙일', value: <FVal v="" icon="appointment-2" /> },
        ]} />
        <div className="f-page-body">
          <FTable title="자재 문서" count={listRows.length} rows={listRows} rowKey={(r) => r.docNo} nav
            onRowClick={(r) => (r.mine ? setOpen(r.docNo) : outOfScope(`자재 문서 ${r.docNo}`))}
            columns={[
              { key: 'd', label: '자재 문서', render: (r) => r.docNo },
              { key: 'y', label: '자재 문서 연도', render: () => String(fiscalYear()) },
              { key: 'mat', label: '자재', render: (r) => <FLink onClick={() => outOfScope(`자재 ${r.material}`)}><NameId n={r.name} id={r.material} /></FLink> },
              { key: 'pl', label: '플랜트', render: () => `${c.plantName} (${c.plant})` },
              { key: 's', label: '저장 위치', render: (r) => `Std. storage 1 (${r.sloc})` },
              { key: 'p', label: '전기일', align: 'right', render: (r) => fmtDate(r.date, df) },
              { key: 'st', label: '재고 유형', render: () => '가용 재고 (01)' },
            ]} />
        </div>
      </FioriShell>
    );
  }

  const one = '1 품목';
  const flow: FlowNode[] = [
    ...(s.poFromPr ? [{ lane: '구매 요청', icon: 'cart', id: s.numbers.prNumber, link: one }] : []),
    { lane: '구매 오더', icon: 'sales-document', id: s.numbers.poNumber, link: one, onClick: () => nav('/step/preview-po') },
    { lane: '자재 문서', icon: 'documents', id: doc.docNo, link: one, cur: true },
    { lane: '회계 전표', icon: 'accounting-document-verification', id: doc.fiDocNo, link: one },
    ...(s.invoice ? [{ lane: '공급업체 송장', icon: 'receipt', id: s.numbers.invoiceDocNumber, onClick: () => nav('/step/display-invoice') }] : []),
  ];
  return (
    <MatDocPage role={step.role} onBack={() => setOpen(null)} flow={flow} doc={{ docNo: doc.docNo, fiDocNo: doc.fiDocNo, date: doc.postingDate, dn: doc.deliveryNote }}
      lines={[{ item: '1', text: c.materialDescription, material: c.materialNumber, qty: `${fmtQty(doc.qty)} ${c.unit}`, plant: `${c.plantName} (${c.plant})`, sloc: doc.sloc }]}
      journal={fiLines(c, doc)}
      outputs={[{ type: 'GOODS_RECEIPT_PO_SLIP', onOpen: () => setPdf('slip') }, { type: 'GOODS_RECEIPT_LABEL', onOpen: () => setPdf('label') }]}>
      <PdfDialog open={pdf === 'slip'} onClose={() => setPdf(null)} title={`입고 전표 ${doc.docNo}`}><GrSlip d={doc} /></PdfDialog>
      <PdfDialog open={pdf === 'label'} onClose={() => setPdf(null)} title={`입고 라벨 ${doc.docNo}`}><GrLabel d={doc} /></PdfDialog>
    </MatDocPage>
  );
}

export function MatDocGui({ step, focus }: StepProps & { focus: Focus }) {
  const s = useDemo();
  const c = s.config;
  const df = c.dateFormat;
  const doc = s.grDocs[s.grDocs.length - 1];
  const [pdf, setPdf] = useState(false);
  if (!doc) return null;
  const year = String(fiscalYear());
  if (focus === 'slip') {
    return (
      <OutputScreen step={step} doc={{ docNo: doc.docNo, year }} rows={['GOODS_RECEIPT_PO_SLIP', 'GOODS_RECEIPT_LABEL'].map((type) => ({ type, material: c.materialNumber }))} onPreview={() => setPdf(true)}>
        <PdfDialog open={pdf} onClose={() => setPdf(false)} title={`입고 전표 ${doc.docNo}`}><GrSlip d={doc} /></PdfDialog>
      </OutputScreen>
    );
  }
  return (
    <MigoScreen step={step} po={s.numbers.poNumber} user="WAREHOUSE_CLERK" supplier={`${c.supplierNumber} ${c.supplierName}`} date={doc.postingDate} df={df} dn={doc.deliveryNote} ok posted={[...s.grDocs].reverse().map((d) => d.docNo)} plant={c.plantName}
      rows={[{ key: '10', text: c.materialDescription, material: c.materialNumber, matGroup: c.materialGroup, qty: doc.qty, ordered: c.quantity, open: 0, unit: c.unit, sloc: doc.sloc }]} stock={{ value: '가용', options: ['가용'] }}
      display={{ docNo: doc.docNo, year, user: 'WAREHOUSE_CLERK', fi: <FiDocument no={doc.fiDocNo} company={c.companyCode} year={year} type="WE" cur={c.currency} date={fmtDate(doc.postingDate, df)} reference={doc.deliveryNote} lines={fiLines(c, doc).map((l) => ({ key: l.n, pk: l.key, acc: l.acc, text: l.text, amt: l.amt }))} /> }} />
  );
}

export const GrSlipFiori = ({ step }: StepProps) => <MatDocFiori step={step} />;
export const GrSlipGui = ({ step }: StepProps) => <MatDocGui step={step} focus="slip" />;
export const GrDetailFiori = ({ step }: StepProps) => <MatDocFiori step={step} />;
export const GrDetailGui = ({ step }: StepProps) => <MatDocGui step={step} focus="detail" />;
