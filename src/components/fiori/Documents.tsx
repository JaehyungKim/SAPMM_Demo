/**
 * Whole Fiori pages that J45 and the other scenarios share. Layout follows screenshots of a
 * Korean S/4HANA system: My Inbox (F0862), Post Goods Receipt for Purchasing Document (F0843),
 * Material Document object page (F1077) and Create Supplier Invoice (F0859).
 * The pages only lay out; data, form state and postings come from the calling screen.
 */
import { ReactNode, useState } from 'react';
import { Dialog, Icon, MessageStrip } from '@ui5/webcomponents-react';
import type { Role } from '../../steps';
import { addDays, fiscalYear, fmtAmt, fmtDate, todayIso } from '../../format';
import { useOrg } from '../../scenarios/types';
import { Help } from '../Help';
import {
  AnchorBar, attachments, Col, FBtn, FDate, FInput, FioriShell, FLink, FlowNode, FooterBar, FormField, FormGrid, FormGroup, FTable, FVal,
  FilterBar, NameId, ObjectPage, OpSection, outOfScope, PageHeader, ProcessFlow, Section, ShellBack, Status,
} from './Fiori';

/* ================================================================= My Inbox */
export interface InboxTask {
  title: string; subtitle: string; kpiLabel: string; kpi: ReactNode; fields: FormField[]; body?: ReactNode; icon?: string;
}
export const OTHER_TASKS = [
  { id: 'o1', title: '구매 요청 10000374 릴리스', from: 'REQUESTER_01', prio: '보통', age: 1 },
  { id: 'o2', title: '공급업체 확인 승인 – PO 4500000411', from: 'PURCHASER', prio: '낮음', age: 3 },
];

/** Task list on the left, task details with tabs on the right; `footer` holds the decisions. */
export function InboxPage({ role, task, strip, footer, children }: { role: Role; task: InboxTask | null; strip?: ReactNode; footer?: ReactNode; children?: ReactNode }) {
  const df = useOrg().dateFormat;
  const [sel, setSel] = useState(task ? 'mine' : 'o1');
  const [tab, setTab] = useState('정보');
  const tasks = [...(task ? [{ id: 'mine', title: task.title, from: 'PURCHASER', prio: '높음', age: 0 }] : []), ...OTHER_TASKS];
  return (
    <FioriShell title="내 수신함" role={role}>
      <div className="inbox">
        <aside className="inbox-list">
          <div className="inbox-list-head"><span>모든 항목 ({tasks.length})</span><span className="f-shell-spacer" />
            {[['sort', '정렬'], ['filter', '필터'], ['multi-select', '다중 선택']].map(([i, t]) => <button key={i} className="f-icon-btn" title={t} onClick={() => outOfScope(t)}><Icon name={i} /></button>)}
          </div>
          <div className="inbox-search"><label className="f-search"><input placeholder="검색" aria-label="작업 검색" /><Icon name="search" /></label></div>
          {tasks.map((t) => (
            <button key={t.id} className={`inbox-item ${sel === t.id ? 'active' : ''}`} onClick={() => setSel(t.id)}>
              <div className="inbox-item-title">{t.title}</div>
              <div className="inbox-item-meta"><span>{t.from}</span><span className={t.prio === '높음' ? 'prio-high' : ''}>{t.prio}</span></div>
              <div className="inbox-item-meta"><span>{fmtDate(addDays(todayIso(), -t.age), df)}</span><span>만기 {fmtDate(addDays(todayIso(), 1 - t.age), df)}</span></div>
            </button>
          ))}
        </aside>
        <main className="inbox-detail">
          {strip && <div className="f-strip">{strip}</div>}
          {task && sel === 'mine' ? (
            <>
              <PageHeader icon={task.icon ?? 'sales-document'} title={task.title} subtitle={task.subtitle} kpis={[{ label: task.kpiLabel, value: task.kpi }]} />
              <AnchorBar tabs={['정보', '코멘트', '첨부파일', '처리 로그', '오브젝트 링크']} active={tab} onChange={setTab} />
              <div className="f-page-body">
                {tab === '정보' && <><Section title="일반 정보"><FormGroup fields={task.fields} /></Section>{task.body}</>}
                {tab === '처리 로그' && <FTable section title="처리 로그" rowKey={(r) => r} rows={['워크플로 시작됨', '작업 생성됨', '수신자 결정: PURCHASING_MANAGER']}
                  columns={[{ key: 'a', label: '작업', render: (r) => r }, { key: 'u', label: '사용자', render: () => 'SYSTEM' }, { key: 'd', label: '일자', render: () => fmtDate(todayIso(), df) }]} />}
                {tab !== '정보' && tab !== '처리 로그' && <p className="f-muted">항목이 없습니다.</p>}
              </div>
              {footer && <FooterBar>{footer}<FBtn trans>로그 표시</FBtn><FBtn trans>클레임</FBtn><FBtn trans>전달</FBtn><FBtn trans>일시 중지</FBtn></FooterBar>}
            </>
          ) : (
            <div className="inbox-empty"><Icon name="inbox" /><p>{task ? '이 데모에서는 맨 위 작업만 처리할 수 있습니다.' : '처리할 작업이 없습니다.'}</p></div>
          )}
        </main>
      </div>
      {children}
    </FioriShell>
  );
}

export function DecisionDialog({ kind, approveLabel = '승인', onSubmit, onClose }: { kind: 'approve' | 'reject' | null; approveLabel?: string; onSubmit: (k: 'approve' | 'reject', note: string) => void; onClose: () => void }) {
  const [note, setNote] = useState('');
  if (!kind) return null;
  return (
    <Dialog open headerText="결정 제출" onClose={onClose} style={{ width: 480 }}
      footer={<div className="f-dialog-footer">
        <FBtn emph disabled={kind === 'reject' && !note.trim()} onClick={() => { onSubmit(kind, note); setNote(''); onClose(); }}>제출</FBtn>
        <FBtn trans onClick={onClose}>취소</FBtn>
      </div>}>
      <p className="f-dialog-text">결정: <b>{kind === 'approve' ? approveLabel : '반려'}</b></p>
      <label className="f-dialog-label">{kind === 'reject' ? <>사유:<i className="f-req">*</i></> : '결정 노트:'}</label>
      <textarea className="f-textarea" rows={4} value={note} onChange={(e) => setNote(e.target.value)} placeholder={kind === 'approve' ? '예: 예산 범위 내 – 승인합니다' : '예: 단가 재협상 필요'} />
    </Dialog>
  );
}

export function InboxFiori({ role, task, done, doneState = 'Positive', approveLabel = '승인', onDecide }: {
  role: Role; task: InboxTask | null; done?: ReactNode; doneState?: 'Positive' | 'Negative'; approveLabel?: string; onDecide: (k: 'approve' | 'reject', note: string) => void;
}) {
  const [dlg, setDlg] = useState<'approve' | 'reject' | null>(null);
  return (
    <InboxPage role={role} task={task} strip={done && <MessageStrip design={doneState} hideCloseButton>{done}</MessageStrip>}
      footer={<><FBtn kind="accept" onClick={() => setDlg('approve')}>{approveLabel}</FBtn><FBtn kind="reject" onClick={() => setDlg('reject')}>반려</FBtn></>}>
      <DecisionDialog kind={dlg} approveLabel={approveLabel} onSubmit={onDecide} onClose={() => setDlg(null)} />
    </InboxPage>
  );
}

/* ================================================================= goods receipt */
export function GrPage<T>({ role, po, supplier, strip, dn, onDn, date, items, footer, children }: {
  role: Role; po: string; supplier: ReactNode; strip?: ReactNode; dn: string; /** undefined once posted */ onDn?: (v: string) => void; date: string;
  items: { rows: T[]; rowKey: (r: T) => string; columns: Col<T>[]; selected: string[]; onSelect: (k: string) => void; error?: ReactNode };
  footer?: ReactNode; children?: ReactNode;
}) {
  const df = useOrg().dateFormat;
  const ro = !onDn;
  return (
    <FioriShell title="구매 문서의 입고 전기" role={role}>
      <div className="gr-top"><label>구매 문서:</label><FVal v={po} /><FBtn>스캔</FBtn></div>
      <ObjectPage
        title={<FLink onClick={() => outOfScope('공급업체')}>{supplier}</FLink>}
        attrs={[{ label: '구매 문서', value: po }, { label: '구매 문서 유형', value: '표준 PO' }, { label: '이동 유형', value: '101 (구매 오더 입고)', help: 'movementType' }]}
        strip={strip}
        footer={footer && <FooterBar info={1}>{footer}</FooterBar>}
        sections={[
          { title: '일반 정보', content: <FormGroup side fields={[
            { label: '인쇄', value: ro ? '개별 전표' : <select className="f-select" aria-label="인쇄"><option>개별 전표</option><option>집합 전표</option><option>출력 없음</option></select> },
            { label: '선하 증권', value: ro ? '' : <FInput label="선하 증권" value="" onChange={() => undefined} /> },
            { label: '노트', value: ro ? '' : <FInput label="노트" value="" onChange={() => undefined} /> },
            { label: '납품서', value: ro ? dn : <FInput label="납품서" value={dn} onChange={onDn} />, help: 'deliveryNote' },
            { label: '증빙일', value: ro ? fmtDate(date, df) : <FDate df={df} value={date} />, required: !ro },
            { label: '전기일', value: ro ? fmtDate(date, df) : <FDate df={df} value={date} />, required: !ro },
          ]} /> },
          { title: '품목', bare: true, content: <>
            <FTable resp section title="품목" count={items.rows.length} {...items} empty="입고할 미결 품목이 없습니다." />
            {items.error && <p className="f-error-text">{items.error}</p>}
          </> },
          attachments,
        ]}
      />
      {children}
    </FioriShell>
  );
}

/* ================================================================= material document */
export interface JournalLine { acc: string; text: string; dc: '차변' | '대변'; amt: number; cc?: string }

export function JournalTable({ lines, title, count }: { lines: JournalLine[]; title?: string; count?: number }) {
  const cur = useOrg().currency;
  const cc = lines.some((l) => l.cc);
  return (
    <FTable section={!!title} title={title} count={count} rowKey={(l) => l.acc + l.dc + (l.cc ?? '')} rows={lines} columns={[
      { key: 'a', label: 'G/L 계정', render: (l) => <NameId n={l.text} id={l.acc} /> },
      ...(cc ? [{ key: 'c', label: '코스트 센터', render: (l: JournalLine) => l.cc ?? '' }] : []),
      { key: 'd', label: '차변', align: 'right', render: (l) => (l.dc === '차변' ? fmtAmt(l.amt, cur) : '') },
      { key: 'h', label: '대변', align: 'right', render: (l) => (l.dc === '대변' ? fmtAmt(Math.abs(l.amt), cur) : '') },
    ]} />
  );
}

export interface MatDocLine { item: string; text: string; material?: string; qty: string; plant: string; sloc: ReactNode }
export function MatDocPage({ role, doc, user = 'WAREHOUSE_CLERK', lines, flow, journal, outputs, onBack, children }: {
  role: Role; doc: { docNo: string; fiDocNo: string; date: string; dn: string }; user?: string; lines: MatDocLine[]; flow: FlowNode[]; journal: JournalLine[];
  outputs: { type: string; onOpen: () => void }[]; onBack?: () => void; children?: ReactNode;
}) {
  const df = useOrg().dateFormat;
  const d = fmtDate(doc.date, df);
  return (
    <FioriShell title="자재 문서" role={role} onBack={onBack}>
      <ObjectPage
        title={`${doc.docNo} ${fiscalYear()}`}
        actions={<><FBtn trans>취소</FBtn><FBtn trans>관련 앱</FBtn></>}
        kpis={[{ label: '취소된 항목 수', value: <span className="f-cancel"><span className="bar" /><i>0/{lines.length}</i></span> }]}
        sections={[
          { title: '일반 정보', content: <FormGrid groups={[
            { title: '일반 데이터', span: 2, fields: [
              { label: '증빙일', value: d }, { label: '생성자', value: user }, { label: '재고 거래 유형', value: '입고 (WE)' }, { label: '전기일', value: d },
              { label: '문서 유형', value: '입고 (WE)' }, { label: '생성일', value: d } ] },
            { title: '문서 노트', span: 2, fields: [{ label: '납품서', value: doc.dn, help: 'deliveryNote' }, { label: '선하 증권', value: '' }, { label: '노트', value: '' }] },
          ]} /> },
          { title: '항목', bare: true, content: (
            <FTable section title="항목" count={lines.length} rows={lines} rowKey={(r) => r.item} minRows={3} columns={[
              { key: 'i', label: '자재 문서 항목', render: (r) => r.item },
              { key: 'm', label: '자재', render: (r) => <NameId n={r.text} id={r.material} /> },
              { key: 'mv', label: '자재 이동 유형', render: () => '구매 오더 입고 (101)' },
              { key: 'q', label: '수량', align: 'right', render: (r) => r.qty },
              { key: 'p', label: '플랜트', render: (r) => r.plant },
              { key: 's', label: '저장 장소', render: (r) => r.sloc },
            ]} />
          ) },
          { title: '회계 전표', bare: true, content: <JournalTable title={`회계 전표 ${doc.fiDocNo}`} count={journal.length} lines={journal} /> },
          { title: '출력 관리', bare: true, content: (
            <FTable section title="출력 항목" count={outputs.length} rows={outputs} rowKey={(r) => r.type} columns={[
              { key: 'i', label: '항목 ID', render: (r) => String(outputs.indexOf(r) + 1) },
              { key: 's', label: '상태', render: () => <Status state="Positive" text="완료됨 (4)" /> },
              { key: 'd', label: '디스패치 시간', render: () => '즉시 (1)' },
              { key: 't', label: '출력 유형', render: (r) => r.type },
              { key: 'c', label: '채널', render: () => '인쇄' },
              { key: 'p', label: '인쇄 대기열', render: () => 'DEFAULT' },
              { key: 'a', label: '조회', render: (r) => <FLink onClick={r.onOpen}>문서 표시</FLink> },
            ]} />
          ) },
          attachments,
          { title: '프로세스 흐름', content: <ProcessFlow nodes={flow} /> },
        ]}
      />
      {children}
    </FioriShell>
  );
}

/* ================================================================= supplier invoice */
export interface InvoiceForm {
  ref: string; setRef: (v: string) => void; gross: string; setGross: (v: string) => void; poRef: string; setPoRef: (v: string) => void;
  /** Items of the referenced PO are assigned to the invoice ("모두 지정"). */
  added: boolean; assign: (on: boolean) => void; balance: number;
}

/** `rows` are the open items of the purchase order; they stay unassigned until "모두 지정". */
export function InvoicePage<T>({ role, po, supplier, form: f, posted, rows, rowKey, columns, assigned, taxBase, taxCode = 'V0', payTerm, strip, below, onPost, onSim, onCancel, children }: {
  role: Role; po: string; supplier: string; form: InvoiceForm; posted: { doc: string; ref: string; amount: number; date: string } | null;
  rows: T[]; rowKey: (r: T) => string; columns: Col<T>[]; assigned: boolean; taxBase: number; taxCode?: string; payTerm: string; strip?: ReactNode; below?: ReactNode;
  onPost: () => void; onSim: () => void; onCancel?: () => void; children?: ReactNode;
}) {
  const c = useOrg();
  const df = c.dateFormat;
  const [more, setMore] = useState(false);
  const on = assigned || !!posted;
  const match = f.poRef.trim() === po;
  const ok = !!posted || (assigned && f.balance === 0);
  const day = fmtDate(posted?.date ?? todayIso(), df);
  const date = posted ? day : <FDate df={df} value={todayIso()} />;
  const empty = (title: string, cols: string[]): OpSection => ({ title, bare: true, content: <FTable section title={title} count={0} rows={[] as number[]} rowKey={String} columns={cols.map((l) => ({ key: l, label: l, render: () => '' }))} /> });
  return (
    <FioriShell title="공급업체 송장 생성" role={role}>
      <ObjectPage
        title={posted ? posted.doc : <span className="f-title light">신규 공급업체 송장</span>}
        subtitle={posted ? `공급업체 송장 · 회계 연도 ${fiscalYear()}` : undefined}
        status={posted && <Status state="Positive" text="전기됨" />}
        kpis={[
          { label: '잔액', value: <span className={`f-balance ${ok ? 'ok' : 'bad'}`}>{fmtAmt(posted ? 0 : f.balance, c.currency)}<Help k="balance" /></span> },
          { label: '송장 발행처', value: supplier },
        ]}
        strip={strip}
        footer={posted ? undefined : (
          <FooterBar message={assigned && f.balance !== 0 ? <span className="f-error-text">잔액이 0이 아닙니다. 총 송장 금액 또는 품목 금액을 확인하십시오.</span> : undefined}>
            {on ? <><FBtn emph disabled={!ok} onClick={onPost}>전기</FBtn><FBtn trans onClick={onSim}>시뮬레이트</FBtn><FBtn trans>초안 저장</FBtn></> : <FBtn emph>점검</FBtn>}
            <FBtn trans onClick={onCancel}>취소</FBtn>
          </FooterBar>
        )}
        sections={[
          { title: '일반 정보', content: <>
            <FormGroup fields={[
              { label: '트랜잭션', value: posted ? '송장' : <select className="f-select" aria-label="트랜잭션"><option>송장</option><option>대변 메모</option><option>후속 차변</option><option>후속 대변</option></select> },
              { label: '송장 일자', value: date, required: !posted },
              { label: '송장 발행처', value: posted ? supplier : <FVal v={supplier} />, required: !posted, help: 'supplier' },
              { label: '회사 코드', value: posted ? c.companyCode : <FVal v={`${c.companyName} (${c.companyCode})`} />, required: !posted, help: 'companyCode' },
              { label: '전기일', value: date, required: !posted },
              { label: '총 송장 금액', value: posted ? fmtAmt(posted.amount, c.currency) : <><FInput label="총 송장 금액" value={f.gross} onChange={f.setGross} align="right" /> {c.currency}</>, required: !posted, help: 'grossAmount' },
              { label: '참조', value: posted ? posted.ref : <FInput label="참조" value={f.ref} onChange={f.setRef} />, help: 'reference' },
              ...(more ? [{ label: '문서 헤더 텍스트', value: posted ? '' : <FInput label="문서 헤더 텍스트" value="" onChange={() => undefined} /> }, { label: '송장 문서 유형', value: '송장 - 총액 (RE)' }] : []),
            ]} />
            <p className="f-more"><FLink onClick={() => setMore(!more)}>{more ? '간략히 보기' : '자세히 보기'}</FLink></p>
          </> },
          { title: '구매 문서 참조', content: <>
            {!posted && (
              <div className="inv-ref">
                <label>참조 문서 범주:<select className="f-select"><option>구매 오더/일정 계약</option><option>납품서</option><option>서비스 입력 시트</option></select></label>
                <label>구매 오더/일정 계약:<FInput vh label="구매 오더" value={f.poRef} onChange={f.setPoRef} /></label>
                <label>지정 옵션:<select className="f-select"><option>제품 및 계획 납품 비용</option></select></label>
                <FBtn trans>고급 선택</FBtn>
              </div>
            )}
            <FTable title="항목" count={on || match ? rows.length : 0} rows={on || match ? rows : []} rowKey={rowKey} minRows={3}
              empty={f.poRef ? `구매 오더 ${f.poRef}에 대해 송장 처리할 미결 입고가 없습니다.` : '항목을 사용할 수 없습니다.'}
              toolbar={posted ? undefined : <>
                <FBtn trans disabled={!match || assigned} onClick={() => f.assign(true)}>모두 지정</FBtn>
                <FBtn trans disabled={!assigned} onClick={() => f.assign(false)}>모두 지정 해제</FBtn>
                <FBtn trans disabled={!assigned}>지정되지 않은 항목 삭제</FBtn>
                <FBtn trans disabled={!assigned}>세금 코드 변경</FBtn>
              </>}
              columns={[
                { key: 'as', label: '지정됨', align: 'center', render: () => <button className={`f-check ${on ? 'on' : ''}`} aria-label="항목 지정" disabled={!!posted} onClick={() => f.assign(!assigned)}>{on && <Icon name="accept" />}</button> },
                ...columns,
              ]} />
            {below}
          </> },
          empty('G/L 계정 항목', ['G/L 계정', '차변/대변', '금액', '세금 코드', '코스트 센터', '품목 텍스트']),
          { title: '세금', content: <>
            <FormGroup fields={[{ label: '세무 신고일', value: day }, { label: '세무 이행일', value: day }, { label: '세금 코드', value: `매입세 0% (${taxCode})`, help: 'taxCode' }, { label: '세금 기준 금액', value: fmtAmt(taxBase, c.currency) }, { label: '세액', value: fmtAmt(0, c.currency) }]} />
            <p className="f-muted">세금 데이터는 자동으로 계산됩니다.</p>
          </> },
          { title: '지급', content: <FormGroup fields={[{ label: '지급 조건', value: payTerm, help: 'paymentTerms' }, { label: '기준일', value: day }, { label: '지급 방법', value: '' }, { label: '지급 보류', value: '' }]} /> },
          { title: '비계획 납품 비용', content: <FormGroup fields={[{ label: '비계획 납품 비용', value: fmtAmt(0, c.currency) }]} /> },
          { title: '노트', content: <textarea className="f-textarea" rows={4} aria-label="노트" readOnly={!!posted} /> },
          attachments,
        ]}
      />
      {children}
    </FioriShell>
  );
}

/* ================================================================= purchase requisitions - professional */
interface PrRow { no: string; draft?: string; type: string; value: string; items: number; status: string; origin: string }
/**
 * Manage Purchase Requisitions - Professional (F2229): the app opens with its list report, "생성" opens the
 * new requisition (`children`); the shell's back button returns to the list. Once saved, the document shows first.
 */
export function PrProfessional({ role, saved, children }: { role: Role; saved?: Omit<PrRow, 'origin'>; children: ReactNode }) {
  const c = useOrg();
  const [open, setOpen] = useState(!!saved);
  if (open) return <ShellBack.Provider value={() => setOpen(false)}>{children}</ShellBack.Provider>;
  const NB = '구매 요청 (NB)', MRP = '자재 소요량 계획';
  const rows: PrRow[] = [
    { no: '', draft: `PURCHASER ${fmtDate(addDays(todayIso(), -1), c.dateFormat)} 15:10:44`, type: NB, value: '', items: 0, status: '저장됨', origin: '' },
    ...(saved ? [{ ...saved, origin: '' }] : []),
    ...[['10000377', 700], ['10000376', 3303.6], ['10000375', 660.72], ['10000374', 2202.4], ['10000373', 4845.28], ['10000371', 1101.2], ['10000370', 880.96]]
      .filter(([no]) => no !== saved?.no).map(([no, v]) => ({ no: String(no), type: NB, value: fmtAmt(Number(v), c.currency), items: 1, status: '승인됨', origin: MRP })),
  ];
  const mine = (r: PrRow) => !!saved && r.no === saved.no;
  return (
    <FioriShell title="구매 요청 관리 - 프로페셔널" role={role}>
      <FilterBar search right={<FBtn trans>합계액 통화</FBtn>} fields={[
        { label: '편집 상태', value: <select className="f-select" aria-label="편집 상태"><option>모두</option><option>내 드래프트</option><option>저장됨</option></select> },
        { label: '구매 요청', value: <FVal v="" /> },
        { label: '문서 유형', value: <select className="f-select" aria-label="문서 유형"><option> </option><option>{NB}</option><option>개괄 계약 요청 (RV)</option></select> },
      ]} />
      <div className="f-page-body">
        <FTable resp variant title="구매 요청" count={rows.length} rows={rows} rowKey={(r) => r.no || 'draft'} nav radio
          onRowClick={(r) => (mine(r) ? setOpen(true) : outOfScope(r.no ? `구매 요청 ${r.no}` : '드래프트'))}
          toolbar={<><FBtn trans disabled>복사</FBtn><FBtn trans onClick={() => setOpen(true)}>생성</FBtn><FBtn trans disabled>삭제</FBtn></>}
          rowClass={(r) => (r.draft ? 'is-draft' : '')}
          columns={[
            { key: 'n', label: '구매 요청', render: (r) => <span className="f-stack"><b>{r.draft ?? '이름 없는 오브젝트'}</b>{r.draft ? <i className="f-link">드래프트</i> : <em>{r.no}</em>}</span> },
            { key: 'i', label: '', render: (r) => (r.draft ? '' : <Icon name="it-system" className="f-origin" />) },
            { key: 't', label: '문서 유형', render: (r) => r.type },
            { key: 'v', label: '합계액', align: 'right', render: (r) => r.value },
            { key: 'c', label: '품목 수', align: 'right', render: (r) => r.items },
            { key: 's', label: '상태', render: (r) => r.status },
            { key: 'o', label: '출처', render: (r) => r.origin },
          ]} />
      </div>
    </FioriShell>
  );
}
