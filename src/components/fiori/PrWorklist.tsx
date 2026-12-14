/**
 * Process Purchase Requisitions (F1048A) as delivered: filter bar, responsive table with the
 * number of sources per item, dialog "선택: 공급처" and the preview of the new purchase order.
 * Shared by J45 and the scenarios that convert requisitions; data and postings come from them.
 */
import { ReactNode, useState } from 'react';
import { Dialog, Icon } from '@ui5/webcomponents-react';
import { fmtAmt, fmtDate, fmtQty } from '../../format';
import { useOrg } from '../../scenarios/types';
import type { Role } from '../../steps';
import { FBtn, FilterBar, FioriShell, FLink, FTable, FVal, NameId, outOfScope } from './Fiori';

export interface PrItem {
  pr: string; item: string; text: ReactNode; material?: string; group: string; qty: number; unit: string; value: number; date: string;
  /** Quantity already ordered. */
  ordered?: number;
  /** "Name (number)" of the assigned supplier. */
  supplier?: string;
  /** Number of possible sources; a click opens `onSources`. */
  sources?: number; onSources?: () => void;
  status?: '편집되지 않음' | 'PO 생성됨' | 'RFQ 생성됨' | '계약 생성됨';
}

export interface PoPreview { fields: [label: string, value: ReactNode][]; body?: ReactNode; onOrder: () => void }

export function PrWorklist({ role, rows, picked, strip, onContract, po, children }: {
  role: Role; rows: PrItem[];
  /** Items (PR/item) ticked at the start; the actions work on them. */
  picked: string[]; strip?: ReactNode; onContract?: () => void;
  /** Present while the picked items can be ordered. */
  po?: PoPreview; children?: ReactNode;
}) {
  const c = useOrg();
  const key = (r: PrItem) => `${r.pr}/${r.item}`;
  const [sel, setSel] = useState(picked);
  const [preview, setPreview] = useState(false);
  const any = sel.length > 0, mine = picked.some((k) => sel.includes(k));
  const order = () => { setPreview(false); po?.onOrder(); };
  return (
    <FioriShell title="구매 요청 처리" role={role}>
      <FilterBar search saveTile variant="표준*" fields={[
        ...['플랜트', '구매 그룹', '구매 조직', '제품 그룹'].map((label) => ({ label, value: <FVal v="" /> })),
        { label: '처리 상태', value: <select className="f-select" aria-label="처리 상태" defaultValue=""><option value="" /><option>편집되지 않음</option><option>RFQ 생성됨</option><option>PO 생성됨</option></select> },
        ...['품목 납품일', '시작일', '종료일', '릴리스일', '요청일', '납품일'].map((label) => ({ label, value: <FVal v="" icon="check-availability" /> })),
      ]} />
      <div className="f-page-body">
        {strip}
        <div className="f-pr-list"><FTable resp exportable nav title="구매 요청" count={rows.length} rows={rows} rowKey={key} onRowClick={(r) => outOfScope(`구매 요청 ${key(r)}`)}
          selected={sel} onSelect={(k) => setSel((x) => (x.includes(k) ? x.filter((y) => y !== k) : [...x, k]))}
          toolbar={<>
            <FBtn trans disabled={onContract ? !mine : !any} onClick={onContract}>계약 생성</FBtn>
            <FBtn trans disabled={!any}>RFQ 생성</FBtn>
            <FBtn trans disabled={!po || !mine} onClick={() => setPreview(true)}>구매 오더 생성</FBtn>
          </>}
          columns={[
            { key: 'pr', label: '품목', render: (r) => <b>{key(r)}</b> },
            { key: 'm', label: '자재', render: (r) => (r.material ? <FLink onClick={() => outOfScope(`자재 ${r.material}`)}><NameId n={r.text} id={r.material} /></FLink> : r.text) },
            { key: 'g', label: '제품 그룹', render: (r) => <span className="f-dim">{r.group}</span> },
            { key: 'q', label: '수량', align: 'right', render: (r) => `${fmtQty(r.qty)} ${r.unit}` },
            { key: 'o', label: '구매 오더 수량', align: 'right', render: (r) => `${fmtQty(r.ordered ?? 0)} ${r.unit}` },
            { key: 'v', label: '총액', align: 'right', render: (r) => fmtAmt(r.value, c.currency) },
            { key: 's', label: '지정된 공급업체', render: (r) => {
              const src = <FLink onClick={r.onSources ?? (() => outOfScope('공급처 선택'))}>{`${r.sources ?? 1} 소스`}</FLink>;
              return r.supplier ? <><FLink onClick={() => outOfScope('공급업체')}>{r.supplier}</FLink><br />(/ {src})</> : src;
            } },
            { key: 'd', label: '납품일', render: (r) => fmtDate(r.date, c.dateFormat) },
            { key: 'p', label: '플랜트', render: () => <NameId stack plain n={c.plantName} id={c.plant} /> },
            { key: 'st', label: '처리 상태', render: (r) => r.status ?? '편집되지 않음' },
            { key: 'e', label: '', render: () => <button className="f-icon-btn" aria-label="빠른 편집" title="빠른 편집" onClick={(e) => { e.stopPropagation(); outOfScope('빠른 편집'); }}><Icon name="edit" /></button> },
          ]} /></div>
      </div>
      {po && (
        <Dialog open={preview} headerText="신규 구매 오더" onClose={() => setPreview(false)} style={{ width: 640 }}
          footer={<div className="f-dialog-footer"><FBtn emph onClick={order}>오더</FBtn><FBtn trans onClick={() => setPreview(false)}>취소</FBtn></div>}>
          <div className="f-preview-grid">{po.fields.map(([l, v]) => [<span key={l}>{l}:</span>, <b key={`${l}v`}>{v}</b>])}</div>
          {po.body}
        </Dialog>
      )}
      {children}
    </FioriShell>
  );
}

export interface SourceRow { no: string; name: string; infoRec: string; total: number }
/** Dialog "선택: 공급처": a click on a source assigns it. */
export function SourceDialog({ open, rows, onPick, onClose }: { open: boolean; rows: SourceRow[]; onPick: (r: SourceRow) => void; onClose: () => void }) {
  const cur = useOrg().currency;
  const [q, setQ] = useState('');
  const hits = rows.filter((r) => `${r.name} ${r.no} ${r.infoRec}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <Dialog open={open} accessibleName="선택: 공급처" onClose={onClose} className="f-dialog" style={{ width: 'min(1000px, 88vw)' }}
      header={<div className="f-src-head"><b>선택: 공급처</b>
        <button className="f-icon-btn on" aria-label="테이블 뷰" title="테이블 뷰"><Icon name="table-view" /></button>
        <button className="f-icon-btn" aria-label="차트 뷰" title="차트 뷰" onClick={() => outOfScope('차트 뷰')}><Icon name="scatter-chart" /></button></div>}
      footer={<div className="f-dialog-footer"><FBtn trans onClick={onClose}>취소</FBtn></div>}>
      <div className="f-src-search"><label className="f-search"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="검색" aria-label="공급처 검색" /><Icon name="search" /></label></div>
      {hits.map((r) => (
        <button key={r.no} className="f-src-row" aria-label={`${r.name} (${r.no})`} onClick={() => onPick(r)}>
          <i className="f-radio" /><NameId stack plain n={`${r.name} (${r.no})`} id={`정보 레코드 (${r.infoRec})`} /><NameId stack plain n="탄소 발자국" id="0.000" /><b>총계 {fmtAmt(r.total, cur)}</b>
        </button>
      ))}
      {!hits.length && <p className="f-muted">항목을 사용할 수 없습니다.</p>}
    </Dialog>
  );
}
