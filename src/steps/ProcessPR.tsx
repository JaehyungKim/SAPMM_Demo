/** Phase 1 – Convert Purchase Requisitions to Purchase Orders (F1048A / ME57). BPD 4.1.1 */
import { jo, pc } from '../josa';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageStrip } from '@ui5/webcomponents-react';
import { useDemo, netValue } from '../store';
import { fmtAmt, fmtQty } from '../format';
import { otherPrs, SOURCES } from '../demoData';
import { FLink, showToast } from '../components/fiori/Fiori';
import { PrWorklist, SourceDialog, type SourceRow } from '../components/fiori/PrWorklist';
import { AssignScreen } from '../components/gui/Transactions';
import type { StepProps } from './types';

/** Candidate sources of supply = purchasing info records from BPD 2.6.2 (+ the configured supplier). */
export function useSources() {
  const c = useDemo((s) => s.config);
  const list = SOURCES.filter((b) => b.supplier !== c.supplierNumber);
  list.unshift({ supplier: c.supplierNumber, name: c.supplierName, price: c.netPrice, infoRec: '5300000215', fixed: true });
  return list;
}

type PrRow = { pr: string; item: string; material: string; text: string; qty: number; unit: string; date: string; plant: string; group: string; mine: boolean };

function usePrRows(): PrRow[] {
  const s = useDemo();
  const c = s.config;
  const mine: PrRow = {
    pr: s.numbers.prNumber, item: '10', material: c.materialNumber, text: c.materialDescription, qty: c.quantity, unit: c.unit,
    date: c.deliveryDate, plant: c.plant, group: c.purchasingGroup, mine: true,
  };
  return [mine, ...otherPrs(c).map((o) => ({ ...o, mine: false }))];
}

export function ProcessPRFiori({ step }: StepProps) {
  const s = useDemo();
  const c = s.config;
  const rows = usePrRows();
  const sources = useSources();
  const nav = useNavigate();
  const [srcOpen, setSrcOpen] = useState(false);
  const closed = s.prStatus === 'Closed';
  const pick = (r: SourceRow) => {
    const src = sources.find((x) => x.supplier === r.no)!;
    s.setConfig({ supplierNumber: src.supplier, supplierName: src.name, netPrice: src.price });
    s.assignSource();
    setSrcOpen(false);
    showToast(`공급업체 ${jo(src.name, '이')} 소스로 지정되었습니다`);
  };
  const order = () => {
    s.createPO();
    showToast(`구매 오더 ${jo(s.numbers.poNumber, '이')} 생성되었습니다`);
    setTimeout(() => nav('/step/create-po'), 900);
  };
  return (
    <PrWorklist role={step.role} picked={[`${s.numbers.prNumber}/10`]}
      rows={rows.map((r, i) => ({
        ...r, group: c.materialGroup, value: r.mine ? netValue(c) : r.qty * [0, 30, 26][i], ordered: r.mine && closed ? r.qty : 0,
        supplier: r.mine && s.prStatus !== 'Open' ? `${c.supplierName} (${c.supplierNumber})` : undefined,
        sources: r.mine ? sources.length : i, onSources: r.mine && !closed ? () => setSrcOpen(true) : undefined, status: r.mine && closed ? 'PO 생성됨' : undefined,
      }))}
      strip={closed && (
        <MessageStrip design="Positive" hideCloseButton className="f-strip">
          구매 요청 {s.numbers.prNumber}{pc(s.numbers.prNumber, '이')} 구매 오더 <FLink onClick={() => nav('/step/create-po')}>{s.numbers.poNumber}</FLink>{pc(s.numbers.poNumber, '로')} 전환되었습니다.
        </MessageStrip>
      )}
      po={s.prStatus !== 'Assigned' ? undefined : {
        onOrder: order,
        fields: [
          ['구매 문서 유형', '표준 PO (NB)'], ['공급업체', `${c.supplierName} (${c.supplierNumber})`], ['구매 조직 / 그룹', `${c.purchasingOrg} / ${c.purchasingGroup}`],
          ['자재', `${c.materialNumber} – ${c.materialDescription}`], ['수량', `${fmtQty(c.quantity)} ${c.unit}`], ['순 오더 금액', fmtAmt(netValue(c), c.currency)], ['참조 구매 요청', `${s.numbers.prNumber} / 10`],
        ],
        body: s.optionalEnabled['approve-po'] && (
          <MessageStrip design="Information" hideCloseButton style={{ marginTop: 12 }}>유연한 워크플로가 활성화되어 있어 저장 후 구매 관리자 승인이 필요합니다.</MessageStrip>
        ),
      }}>
      <SourceDialog open={srcOpen} onClose={() => setSrcOpen(false)} onPick={pick}
        rows={sources.map((x) => ({ no: x.supplier, name: x.name, infoRec: x.infoRec, total: x.price * c.quantity }))} />
    </PrWorklist>
  );
}

export function ProcessPRGui({ step }: StepProps) {
  const s = useDemo();
  const rows = usePrRows();
  const src = useSources()[0];
  const c = s.config;
  const assign = () => {
    s.setConfig({ supplierNumber: src.supplier, supplierName: src.name, netPrice: src.price });
    s.assignSource();
  };
  const green = (info: string, no: string) => `Info Rec   ${info}   공급업체   ${no.padStart(10, '0')}   P.Org ${c.purchasingOrg}`;
  return (
    <AssignScreen step={step} df={c.dateFormat} picked={[`${s.numbers.prNumber}10`]}
      rows={rows.map((r) => ({ ...r, matGroup: c.materialGroup, sloc: c.storageLocation, source: r.mine ? (s.prStatus === 'Open' ? undefined : green(src.infoRec, src.supplier)) : undefined, po: r.mine && s.prStatus === 'Closed' ? s.numbers.poNumber : undefined }))}
      onAssign={s.prStatus === 'Open' ? assign : undefined} onCreate={s.prStatus === 'Assigned' ? () => s.createPO() : undefined} />
  );
}
