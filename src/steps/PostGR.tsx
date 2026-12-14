/** Phase 7 – Post Goods Receipt for Purchasing Document (F0843 / MIGO, movement type 101). BPD 4.1.9 */
import { pc } from '../josa';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dialog, Icon, MessageStrip } from '@ui5/webcomponents-react';
import { useDemo, grQty } from '../store';
import { fmtQty, todayIso } from '../format';
import { FBtn, FInput, FLink, NameId, Status, type Col } from '../components/fiori/Fiori';
import { GrPage } from '../components/fiori/Documents';
import { MigoScreen } from '../components/gui/Transactions';
import { Help } from '../components/Help';
import { ROLE_USER } from '../steps';
import { useSharedState } from '../sharedState';
import type { StepProps } from './types';

const STOCK_TYPES = ['가용 재고', '품질 검사', '보류 재고'];

function useGrForm() {
  const s = useDemo();
  const open = Math.max(0, s.config.quantity - grQty(s));
  const k = `gr:${s.numbers.poNumber}:${s.grDocs.length}:`;
  const [qty, setQty] = useSharedState(k + 'qty', open);
  const [sloc, setSloc] = useSharedState(k + 'sloc', s.config.storageLocation);
  const [dn, setDn] = useSharedState(k + 'dn', 'DN-' + s.numbers.poNumber.slice(-4));
  const [stock, setStock] = useSharedState(k + 'stock', STOCK_TYPES[0]);
  const [ok, setOk] = useSharedState(k + 'ok', true);
  return { s, open, qty, setQty, sloc, setSloc, dn, setDn, stock, setStock, ok, setOk };
}

export function PostGRFiori({ step }: StepProps) {
  const f = useGrForm();
  const { s } = f;
  const c = s.config;
  const nav = useNavigate();
  const [done, setDone] = useState<string | null>(null);
  const post = () => {
    s.postGR(f.qty, f.dn, f.sloc);
    setDone(String(s.numbers.grDocBase + s.grDocs.length));
  };
  const invalid = f.qty <= 0 || f.qty > f.open * 1.1;
  return (
    <GrPage role={step.role} po={s.numbers.poNumber} supplier={c.supplierName} dn={f.dn} onDn={f.setDn} date={todayIso()}
      strip={s.grDocs.length > 0 && (
        <MessageStrip design={f.open === 0 ? 'Positive' : 'Information'} hideCloseButton>
          {f.open === 0 ? '모든 품목이 입고 완료되었습니다.' : `부분 입고 – 미결 수량 ${fmtQty(f.open)} ${c.unit}.`} 자재 문서: {s.grDocs.map((d, i) => <span key={d.docNo}>{i > 0 && ', '}<FLink onClick={() => nav('/step/gr-detail')}>{d.docNo}</FLink> ({fmtQty(d.qty)} {c.unit})</span>)}
        </MessageStrip>
      )}
      footer={f.open > 0 && <><FBtn emph disabled={!f.ok || invalid} onClick={post}>전기</FBtn><FBtn trans onClick={() => nav('/step/launchpad')}>취소</FBtn></>}
      items={{
        rows: f.open > 0 ? [1] : [], rowKey: () => '10', selected: f.ok ? ['10'] : [], onSelect: () => f.setOk(!f.ok),
        error: invalid && f.open > 0 && '납품된 수량은 0보다 크고 미결 수량 + 초과 납품 허용치(10%) 이내여야 합니다.',
        columns: [
          { key: 'm', label: '자재', render: () => <NameId stack n={c.materialDescription} id={c.materialNumber} /> },
          { key: 'o', label: '미결 수량', align: 'right', render: () => `${fmtQty(f.open)} ${c.unit}` },
          { key: 'q', label: '납품됨', render: () => <span className="f-nowrap"><FInput label="납품됨" value={f.qty} w={80} align="right" onChange={(v) => f.setQty(Number(v) || 0)} /> {c.unit}</span> },
          { key: 'd', label: '배분', render: () => <FBtn trans icon="split" title="배분" /> },
          { key: 'p', label: '플랜트', render: () => `${c.plantName} (${c.plant})` },
          { key: 'sl', label: '저장 장소', render: () => <><FInput vh label="저장 장소" value={f.sloc} w={110} onChange={f.setSloc} /><Help k="sloc" /></> },
          { key: 'st', label: '재고 유형', render: () => <><select className="f-select" aria-label="재고 유형" value={f.stock} onChange={(e) => f.setStock(e.target.value)}>{STOCK_TYPES.map((t) => <option key={t}>{t}</option>)}</select><Help k="stockType" /></> },
        ] as Col<number>[],
      }}>
      <Dialog open={!!done} headerText="성공" onClose={() => setDone(null)} style={{ width: 420 }}
        footer={<div className="f-dialog-footer">
          <FBtn emph onClick={() => { setDone(null); nav('/step/gr-detail'); }}>자재 문서 표시</FBtn>
          <FBtn onClick={() => setDone(null)}>닫기</FBtn>
        </div>}>
        <div className="f-success"><Icon name="message-success" /> 자재 문서 {done}{pc(done, '이')} 전기되었습니다.</div>
        <div className="f-dialog-text">재고 증가: {fmtQty(f.qty)} {c.unit} · {f.stock} · 저장 장소 {f.sloc}<br />상태: <Status state="Positive" text={f.open === 0 ? '입고 완료' : '부분 입고'} /></div>
      </Dialog>
    </GrPage>
  );
}

export function PostGRGui({ step }: StepProps) {
  const f = useGrForm();
  const { s } = f;
  const c = s.config;
  const open = f.open > 0;
  return (
    <MigoScreen step={step} po={s.numbers.poNumber} user={ROLE_USER[step.role].name} supplier={`${c.supplierNumber} ${c.supplierName}`} date={todayIso()} df={c.dateFormat}
      dn={f.dn} setDn={f.setDn} ok={f.ok} setOk={f.setOk} setQty={open ? (_, q) => f.setQty(q) : undefined} setSloc={f.setSloc} posted={s.grDocs.map((d) => d.docNo)} plant={c.plantName}
      rows={open ? [{ key: '10', text: c.materialDescription, material: c.materialNumber, matGroup: c.materialGroup, qty: f.qty, ordered: c.quantity, open: f.open, unit: c.unit, sloc: f.sloc }] : []}
      stock={{ value: f.stock, options: STOCK_TYPES, onChange: f.setStock }}
      onPost={open && f.ok && f.qty > 0 ? () => s.postGR(f.qty, f.dn, f.sloc) : undefined}
      warn={!open && `문서 ${s.numbers.poNumber}에 선택 가능한 품목이 포함되지 않았습니다 (입고 완료: ${s.grDocs.map((d) => d.docNo).join(', ')})`} />
  );
}
