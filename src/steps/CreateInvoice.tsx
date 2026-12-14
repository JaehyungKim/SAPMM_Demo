/** Phase 10 – Create Supplier Invoice with PO/GR relation (F0859 / MIRO). BPD 4.1.16.1 Option A */
import { pc } from '../josa';
import { ReactNode, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dialog, Icon, MessageStrip } from '@ui5/webcomponents-react';
import { useDemo, grQty } from '../store';
import { fiscalYear, fmtAmt, fmtNum, fmtQty, todayIso } from '../format';
import { FBtn, FInput, FLink, NameId, type Col } from '../components/fiori/Fiori';
import { InvoicePage, JournalTable } from '../components/fiori/Documents';
import { MiroScreen } from '../components/gui/Transactions';
import { payTermText } from './PurchaseOrder';
import { useSharedState } from '../sharedState';
import type { StepProps } from './types';

function useInvoiceForm() {
  const s = useDemo();
  const c = s.config;
  const gr = grQty(s);
  const expected = Math.round(gr * c.netPrice * 100) / 100;
  const k = `inv:${s.numbers.invoiceDocNumber}:${s.grDocs.length}:`;
  const [reference, setReference] = useSharedState(k + 'ref', `INV-${fiscalYear()}-001`);
  const [gross, setGross] = useSharedState(k + 'gross', String(expected.toFixed(2)));
  const [poRef, setPoRef] = useSharedState(k + 'po', s.numbers.poNumber);
  const [added, setAdded] = useSharedState(k + 'added', false);
  const [qty, setQty] = useSharedState(k + 'qty', gr);
  const [amount, setAmount] = useSharedState(k + 'amount', expected);
  const [selected, setSelected] = useSharedState(k + 'sel', true);
  const grossNum = Number(gross.replace(/,/g, '')) || 0;
  const items = added && selected ? amount : 0;
  const tax = 0; // V0
  const balance = Math.round((grossNum - items - tax) * 100) / 100;
  const addRef = () => {
    if (poRef.trim() === s.numbers.poNumber) { setAdded(true); setQty(gr); setAmount(expected); return true; }
    return false;
  };
  return { s, c, gr, expected, reference, setReference, gross, setGross, grossNum, poRef, setPoRef, added, setAdded, addRef, qty, setQty, amount, setAmount, selected, setSelected, items, tax, balance };
}

function SimDialog({ open, onClose, f }: { open: boolean; onClose: () => void; f: ReturnType<typeof useInvoiceForm> }) {
  const { c } = f;
  return (
    <Dialog open={open} headerText="시뮬레이션" onClose={onClose} className="f-dialog" style={{ width: 760 }}
      footer={<div className="f-dialog-footer"><FBtn onClick={onClose}>닫기</FBtn></div>}>
      <JournalTable lines={[
        { acc: c.glGrir, text: 'GR/IR Clearing - Purchased Goods', dc: '차변', amt: f.items },
        { acc: c.supplierNumber, text: c.supplierName, dc: '대변', amt: -f.items },
      ]} />
    </Dialog>
  );
}

export function CreateInvoiceFiori({ step }: StepProps) {
  const f = useInvoiceForm();
  const { s, c } = f;
  const nav = useNavigate();
  const [sim, setSim] = useState(false);
  const [done, setDone] = useState(false);
  const posted = s.invoiceStatus === 'Posted';
  const post = () => {
    s.postInvoice({ reference: f.reference, amount: f.items, qty: f.qty, invoiceDate: todayIso(), postingDate: todayIso() });
    setDone(true);
  };
  const stop = (n: ReactNode) => <span onClick={(e) => e.stopPropagation()}>{n}</span>;
  const edit = f.added && !posted;
  return (
    <InvoicePage role={step.role} po={s.numbers.poNumber} supplier={`${c.supplierName} (${c.supplierNumber})`}
      form={{ ref: f.reference, setRef: f.setReference, gross: f.gross, setGross: f.setGross, poRef: f.poRef, setPoRef: f.setPoRef, added: f.added, assign: (on) => { if (on) f.addRef(); else f.setAdded(false); }, balance: f.balance }}
      posted={posted ? { doc: s.numbers.invoiceDocNumber, ref: s.invoice!.reference, amount: s.invoice!.amount, date: s.invoice!.postingDate } : null}
      rows={[1]} rowKey={() => '1'} assigned={f.added} taxBase={posted ? s.invoice!.amount : f.items} taxCode={c.taxCode} payTerm={`${payTermText(c.paymentTerms)} (${c.paymentTerms})`}
      onPost={post} onSim={() => setSim(true)} onCancel={() => nav('/step/launchpad')}
      strip={posted && (
        <MessageStrip design="Positive" hideCloseButton>
          공급업체 송장 {s.numbers.invoiceDocNumber} / {fiscalYear()}{pc(fiscalYear(), '이')} 전기되었습니다 (분개 {s.numbers.accountingDocNumber}). <FLink onClick={() => nav('/step/display-invoice')}>송장 리스트에서 확인</FLink>
        </MessageStrip>
      )}
      columns={[
        { key: 'i', label: '송장 항목', render: () => '1' },
        { key: 'm', label: '내역', render: () => <NameId n={c.materialDescription} id={c.materialNumber} /> },
        { key: 'po', label: '구매 문서/항목', render: () => <FLink onClick={() => nav('/step/preview-po')}>{s.numbers.poNumber}/10</FLink> },
        { key: 'a', label: '금액', align: 'right', render: () => edit ? stop(<><FInput label="금액" value={f.amount} w={92} align="right" onChange={(v) => f.setAmount(Number(v) || 0)} /> {c.currency}</>) : fmtAmt(posted ? s.invoice!.amount : f.expected, c.currency) },
        { key: 'q', label: '수량', align: 'right', render: () => edit ? stop(<><FInput label="수량" value={f.qty} w={70} align="right" onChange={(v) => { const q = Number(v) || 0; f.setQty(q); f.setAmount(Math.round(q * c.netPrice * 100) / 100); }} /> {c.unit}</>) : `${fmtQty(posted ? s.invoice!.qty : f.gr)} ${c.unit}` },
        { key: 't', label: '세금 코드', render: () => `${c.taxCode} (매입세 0%)` },
        { key: 'ref', label: '입고 참조', render: () => s.grDocs.map((d) => d.docNo).join(', ') },
      ] as Col<number>[]}>
      <SimDialog open={sim} onClose={() => setSim(false)} f={f} />
      <Dialog open={done} headerText="성공" onClose={() => setDone(false)} style={{ width: 460 }}
        footer={<div className="f-dialog-footer"><FBtn emph onClick={() => { setDone(false); nav('/step/display-invoice'); }}>송장 표시</FBtn><FBtn onClick={() => setDone(false)}>닫기</FBtn></div>}>
        <div className="f-success"><Icon name="message-success" /> 공급업체 송장 {s.numbers.invoiceDocNumber}{pc(s.numbers.invoiceDocNumber, '이')} 전기되었습니다.</div>
        <p className="f-dialog-text">분개: {s.numbers.accountingDocNumber} (RE) · 회계 연도 {fiscalYear()}</p>
      </Dialog>
    </InvoicePage>
  );
}

export function CreateInvoiceGui({ step }: StepProps) {
  const f = useInvoiceForm();
  const { s, c } = f;
  const [sim, setSim] = useState(false);
  const posted = s.invoiceStatus === 'Posted';
  const shown = f.added || posted;
  const setQty = (q: number) => { f.setQty(q); f.setAmount(Math.round(q * c.netPrice * 100) / 100); };
  return (
    <MiroScreen step={step} company={{ code: c.companyCode, name: c.companyName }} cur={c.currency} df={c.dateFormat} po={s.numbers.poNumber} poRef={f.poRef} setPoRef={f.setPoRef} onApply={f.addRef}
      date={posted ? s.invoice!.postingDate : todayIso()} reference={posted ? s.invoice!.reference : f.reference} setReference={posted ? undefined : f.setReference}
      gross={posted ? fmtNum(s.invoice!.amount) : f.gross} setGross={posted ? undefined : f.setGross} balance={f.balance} ready={f.added} posted={posted}
      supplier={{ no: c.supplierNumber, name: c.supplierName, city: c.supplierCity }} payTerm={{ code: c.paymentTerms, text: payTermText(c.paymentTerms) }} taxCode={c.taxCode}
      lines={shown ? [{ key: '1', amount: posted ? s.invoice!.amount : f.amount, qty: posted ? s.invoice!.qty : f.qty, unit: c.unit, poItem: '10', text: c.materialDescription, taxCode: c.taxCode }] : []}
      selected={f.selected} onToggle={posted ? undefined : () => f.setSelected(!f.selected)} setAmount={posted ? undefined : f.setAmount} setQty={posted ? undefined : setQty}
      onSim={f.added ? () => setSim(true) : undefined}
      onPost={posted || f.balance !== 0 || !f.added ? undefined : () => s.postInvoice({ reference: f.reference, amount: f.items, qty: f.qty, invoiceDate: todayIso(), postingDate: todayIso() })}>
      <SimDialog open={sim} onClose={() => setSim(false)} f={f} />
    </MiroScreen>
  );
}
