/** Phase 3 – Approve Purchase Order via flexible workflow (My Inbox F0862 / SBWP). BPD 4.1.3 */
import { jo } from '../josa';
import { useDemo, netValue } from '../store';
import { fmtAmt, fmtDate, fmtNum, fmtQty, todayIso } from '../format';
import { FTable, NameId, showToast } from '../components/fiori/Fiori';
import { InboxFiori, InboxGui } from '../scenarios/shared/ui';
import type { StepProps } from './types';

export function ApprovePOFiori({ step }: StepProps) {
  const s = useDemo();
  const c = s.config;
  const po = s.numbers.poNumber;
  const pending = s.poStatus === 'Pending Approval';
  return (
    <InboxFiori step={step}
      task={!pending ? null : {
        title: `구매 오더 ${po} 릴리스`, subtitle: `${c.supplierName} · 생성자 PURCHASER (${fmtDate(todayIso(), c.dateFormat)})`, kpiLabel: '정가', kpi: fmtAmt(netValue(c), c.currency),
        fields: [
          { label: '공급업체', value: `${c.supplierName} (${c.supplierNumber})`, help: 'supplier' },
          { label: '구매 그룹', value: c.purchasingGroup, help: 'purchGroup' },
          { label: '구매 조직', value: c.purchasingOrg, help: 'purchOrg' },
          { label: '회사 코드', value: c.companyCode },
          { label: '지급 조건', value: c.paymentTerms, help: 'paymentTerms' },
          { label: '워크플로', value: 'Test Workflow for Purchase Order' },
        ],
        body: (
          <FTable section title="품목" count={1} rowKey={() => '10'} rows={[1]} columns={[
            { key: 'i', label: '품목', render: () => '00010' },
            { key: 'm', label: '자재', render: () => <NameId n={c.materialDescription} id={c.materialNumber} /> },
            { key: 'q', label: '오더 수량', align: 'right', render: () => `${fmtQty(c.quantity)} ${c.unit}` },
            { key: 'p', label: '오더 단가', align: 'right', render: () => fmtAmt(c.netPrice, c.currency) },
            { key: 'd', label: '납품일', render: () => fmtDate(c.deliveryDate, c.dateFormat) },
            { key: 'v', label: '순 오더 금액', align: 'right', render: () => fmtAmt(netValue(c), c.currency) },
          ]} />
        ),
      }}
      done={!pending && s.poStatus !== 'None' && <>구매 오더 {po}: {s.poStatus === 'Rejected' ? `반려됨 – ${s.rejectReason}` : '승인 완료 – 공급업체에 발송되었습니다.'}</>}
      doneState={s.poStatus === 'Rejected' ? 'Negative' : 'Positive'}
      onDecide={(k, note) => {
        if (k === 'approve') s.approvePO(note); else s.rejectPO(note);
        showToast(`구매 오더 ${jo(po, '이')} ${k === 'approve' ? '승인' : '반려'}되었습니다`);
      }}
    />
  );
}

export function ApprovePOGui({ step }: StepProps) {
  const s = useDemo();
  const c = s.config;
  const po = s.numbers.poNumber;
  const pending = s.poStatus === 'Pending Approval';
  return (
    <InboxGui step={step} task={pending ? `구매 오더 ${po} 릴리스 (${fmtAmt(netValue(c), c.currency)})` : null}
      onDecide={(k) => (k === 'approve' ? s.approvePO('SBWP에서 승인') : s.rejectPO('SBWP에서 반려'))}
      done={!pending && s.poStatus !== 'None' && <>구매 오더 {po}: {s.poStatus === 'Rejected' ? '반려됨' : '릴리스됨'}</>}
      preview={<>
        <b>작업 설명</b><br />
        구매 오더 {po} (공급업체 {c.supplierNumber} {c.supplierName})를 릴리스하십시오.<br />
        자재 {c.materialNumber}, {fmtQty(c.quantity)} {c.unit} × {fmtNum(c.netPrice)} {c.currency} = {fmtAmt(netValue(c), c.currency)}
      </>}
    />
  );
}
