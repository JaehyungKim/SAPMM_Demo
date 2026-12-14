/**
 * Purchasing transactions rebuilt from screenshots of a real system (SAP GUI, Signature theme).
 * Every screen gets its business data as props, so J45 and the other scenarios share them:
 * ME57 (selection + ABAP list), ME51N, MIGO and MIRO.
 */
import { ReactNode, useState } from 'react';
import { fmtDate, fmtNum, fmtQty, todayIso } from '../../format';
import type { StepDef } from '../../steps';
import type { DateFormat } from '../../store';
import { Help } from '../Help';
import { gAmt, GBtn, GCheck, GEditor, GField, GGroup, GIcons, GLight, GList, GRange, GSect, GStatus, GTable, GTabs, GTreeRow, GuiWindow, type GIcon, type ListLine } from './Gui';
import { G } from './icons';

/** Cart + document type + number, the first line of ME2xN and ME5xN. */
export const DocTypeLine = ({ type, number, open, children }: { type: string; number: string; open: boolean; children?: ReactNode }) => (
  <div className="g-po-head">
    <span className="g-cart">{G.cart}</span>
    <select className="g-select" style={{ width: 160 }} disabled={!open} aria-label="문서 유형"><option>{type}</option></select>
    <input className={`g-input g-mono ${open ? 'g-open' : 'g-ro'}`} style={{ width: 92 }} value={number} readOnly aria-label="문서 번호" />
    {children}
  </div>
);

/** Icon buttons under the item overview of ME2xN. */
export const ITEM_TOOLS = (ro: boolean): GIcon[] => [
  ['detail', '상세 정보'], null, ['selAll', '모두 선택'], ['selNone', '모두 선택 해제'], null, ['trash', '삭제', ro], ['lock', '보류', ro], ['unlock', '보류 해제', ro], null, ['copy', '복사', ro], null,
  ['sortAsc', '오름차순 정렬'], ['sortDesc', '내림차순 정렬'], ['filter', '필터 설정'], null, ['hier', '하위 품목', ro], ['columns', '레이아웃'],
];

/** "품목 [ 10 ] TG12 , Locks" with previous / next item. */
export const ItemPicker = ({ items, value, onChange }: { items: { item: string; text: string }[]; value: string; onChange: (v: string) => void }) => {
  const i = items.findIndex((x) => x.item === value);
  return (
    <div className="g-icons">
      <span className="g-field"><label style={{ width: 110 }}>품목</label><select className="g-select" style={{ width: 320 }} aria-label="품목 선택" value={value} onChange={(e) => onChange(e.target.value)}>{items.map((x) => <option key={x.item} value={x.item}>{`[ ${x.item} ] ${x.text}`}</option>)}</select></span>
      <span className="g-gap" /><GBtn icon={G.up} title="이전 품목" disabled={i <= 0} onClick={() => onChange(items[i - 1].item)} /><GBtn icon={G.down} title="다음 품목" disabled={i >= items.length - 1} onClick={() => onChange(items[i + 1].item)} />
    </div>
  );
};

/* ================================================================= ME57 */
export interface AssignRow {
  pr: string; item: string; material: string; text: string; qty: number; unit: string; date: string; plant: string; group: string; matGroup: string; sloc?: string; acct?: string; requester?: string; track?: string;
  /** Assigned source of supply, printed as a green line below the requisition. */
  source?: ReactNode; po?: string;
}
export function AssignScreen({ step, rows, picked, df, onAssign, onCreate, message }: {
  step: StepDef; rows: AssignRow[]; /** Keys (pr + item) ticked when the list opens. */ picked: string[]; df: DateFormat; onAssign?: () => void; onCreate?: () => void; message?: ReactNode;
}) {
  const started = rows.some((r) => picked.includes(r.pr + r.item) && (r.source || r.po));
  const [list, setList] = useState(started);
  const [sel, setSel] = useState(picked);
  const any = picked.some((k) => sel.includes(k));
  if (!list) {
    return (
      <GuiWindow title="구매 요청 지정 및 처리" tcode={step.tcode} role={step.role} selection onSave={undefined}
        appToolbar={<><GBtn onClick={() => setList(true)}>실행 (F8)</GBtn><GBtn icon={G.variant} title="변형 가져오기" /><GBtn icon={G.listSet} title="동적 선택" /><GBtn icon={G.plusBox} title="모든 선택" /></>}>
        <div className="g-pad"><div className="g-sels">
          <GRange label="구매 요청" w={88} cur />
          <GRange label="구매 그룹" w={32} />
          <GRange label="자재" w={152} /><GRange label="제조업체 부품 번호" w={152} />
          <GRange label="자재 그룹" w={80} /><GRange label="요청 추적 번호" w={88} />
          <GRange label="리스트범위" value="A" w={88} single />
          <GRange label="플랜트" value={rows[0].plant} w={40} /><GRange label="전표 유형" w={40} /><GRange label="품목 범주" w={16} /><GRange label="계정 지정 범주" w={16} />
          <GRange label="납품일" w={88} /><GRange label="릴리스일" w={88} /><GRange label="자재 계획자/관리자" w={32} /><GRange label="처리상태" w={16} /><GRange label="고정 공급업체" w={88} /><GRange label="보류 지시자" w={16} />
          <GRange label="요청자" w={104} single /><GRange label="정렬지시자" value="1" w={16} single />
          {([['지정된 구매 요청', false], ['보류된 구매 요청 리스트도 포함', false], ['마감된 요청', false], ['"분할 오더" 요청', true], ['릴리스된 요청만', false], ['전체 릴리스 요청', true], ['품목 중심 릴리스 요청', true], ['개괄 계약 요청', false], ['계층구조 제외', false]] as [string, boolean][])
            .map(([l, v]) => <GCheck key={l} open label={l} checked={v} />)}
          <GRange label="코스트 센터" w={88} /><GRange label="WBS 요소" w={152} /><GRange label="오더" w={104} /><GRange label="자산" w={104} />
        </div></div>
      </GuiWindow>
    );
  }
  const lines: ListLine[] = [
    { tone: 'cyan', cells: [[2, '자재'], [24, '내역'], [72, 'PGp'], [80, '자재그룹']] },
    { tone: 'cyan', cells: [[2, '요청'], [15, '품목'], [25, '요청 수량', 14], [44, 'Un'], [50, '납품일'], [63, '요청자'], [80, 'Plnt SLoc']] },
    { tone: 'cyan', cells: [[2, 'S C R OTy.'], [17, 'A'], [25, '오더 수량', 14], [44, 'Un'], [50, '릴리스일'], [63, '추적 번호'], [80, 'SPl. MC']] },
    { tone: 'rule' },
  ];
  rows.forEach((r, i) => {
    const tone = i % 2 ? 'white' : 'blue';
    const k = r.pr + r.item;
    const flip = () => setSel((x) => (x.includes(k) ? x.filter((y) => y !== k) : [...x, k]));
    lines.push(
      { tone, cells: [[0, <input type="checkbox" key="c" aria-label={`구매 요청 ${r.pr} 선택`} checked={sel.includes(k)} onChange={flip} />], [2, r.material], [24, r.text], [72, r.group], [80, r.matGroup]] },
      { tone, cells: [[2, r.pr], [15, r.item.padStart(5, '0')], [25, fmtQty(r.qty), 14], [44, r.unit], [48, 'D'], [50, fmtDate(r.date, df)], [63, r.requester ?? ''], [80, `${r.plant} ${r.sloc ?? ''}`]] },
      { tone, cells: [[2, `${r.po ? 'B' : 'N'} ${r.acct ? 'R' : 'B'}`], [8, 'NB'], [17, r.acct ?? ''], [25, r.po ? fmtQty(r.qty) : '', 14], [44, r.po ? r.unit : ''], [50, fmtDate(todayIso(), df)], [63, r.track ?? '']] },
    );
    if (r.source) lines.push({ tone: 'green', cells: [[2, r.source]] });
    if (r.po) lines.push({ tone: 'green', cells: [[2, `구매 오더   ${r.po} 00010`]] });
  });
  return (
    <GuiWindow title="구매 요청 지정 및 처리" tcode={step.tcode} role={step.role}
      appToolbar={<>
        <GBtn icon={G.detail} title="상세 정보 선택" /><GBtn icon={G.docGo} title="구매 요청 표시" />
        <GBtn disabled={!onAssign || !any} onClick={onAssign}>자동 지정</GBtn><GBtn icon={G.columns}>지정</GBtn><GBtn icon={G.reverse}>지정 취소</GBtn><GBtn>공급업체 제외</GBtn><GBtn>수동 지정</GBtn>
        <span className="g-sep" /><GBtn disabled={!onCreate || !any} onClick={onCreate}>지정 개요 → 구매 오더 생성</GBtn>
      </>}>
      <GList cols={91} lines={lines} />
      {message && <GStatus>{message}</GStatus>}
    </GuiWindow>
  );
}

/* ================================================================= ME51N */
export interface PrLine { item: string; acct?: string; material: string; text: string; qty: number; unit: string; date: string; matGroup: string; plant: string; sloc?: string; group: string; requester?: string; track?: string; price: number; supplier?: string; porg?: string; agreement?: string }
const PR_TABS = ['자재 데이터', '수량/일자', '평가', '공급처', '상태', '담당자', '텍스트', '납품처 주소'];

export function PrScreen({ step, type, number, rows, cur, df, plantName, done, onSave, message }: {
  step: StepDef; type: string; number: string; rows: PrLine[]; cur: string; df: DateFormat; plantName: string; done: boolean; onSave: () => void; message?: ReactNode;
}) {
  const acct = rows.some((r) => r.acct);
  const tabs = acct ? [...PR_TABS.slice(0, 3), '계정 지정', ...PR_TABS.slice(3)] : PR_TABS;
  const [tab, setTab] = useState(acct ? '계정 지정' : '수량/일자');
  const [item, setItem] = useState(rows[0].item);
  const [note, setNote] = useState('');
  const open = !done;
  const r = rows.find((x) => x.item === item) ?? rows[0];
  return (
    <GuiWindow title={done ? `${type} ${number} 조회` : '구매 요청 생성'} tcode={step.tcode} role={step.role} onSave={done ? undefined : onSave}
      appToolbar={<>
        <GBtn>문서 개요 설정</GBtn><span className="g-sep" /><GBtn icon={G.create} title="생성" /><GBtn icon={G.copy} title="복사" /><span className="g-sep" />
        <GBtn icon={G.holdTree} title="점검" disabled={done} /><GBtn icon={G.messages} title="메시지" /><GBtn icon={G.info} title="도움말" /><GBtn>개인 설정</GBtn><span className="g-sep" /><GBtn>템플릿으로 저장</GBtn><GBtn>템플릿에서 로드</GBtn><GBtn>품목 기준</GBtn>
      </>}>
      <div className="g-pad">
        <DocTypeLine type={type} number={done ? number : ''} open={open}>
          <span style={{ marginLeft: 24 }}><GCheck label="공급처 결정" checked open={open} /></span>
          <GField label="내역" open={open} value="" w={220} lw={70} />
        </DocTypeLine>
        <GSect name="헤더"><GTabs tabs={['텍스트']} active="텍스트" onChange={() => undefined}><GEditor types={['헤더 노트']} text={note} onChange={open ? setNote : undefined} /></GTabs></GSect>
        <GSect name="품목 개요">
          <GTable alv edit={open} minRows={6} rows={rows} rowKey={(x) => x.item} selected={[item]} onSelect={setItem} columns={[
            { key: 'st', label: '상태', w: 28, align: 'center', render: () => <span className="g-tree-icon">{done ? G.check : G.warn}</span> },
            { key: 'i', label: '품목', w: 34, align: 'right', render: (x) => x.item },
            { key: 'a', label: 'A', w: 20, render: (x) => x.acct?.slice(0, 1) ?? '' }, { key: 'c', label: 'I', w: 20, render: () => '' },
            { key: 'm', label: '자재', w: 70, render: (x) => x.material }, { key: 't', label: '내역', w: 180, render: (x) => x.text },
            { key: 'q', label: '요청 수량', w: 56, align: 'right', render: (x) => fmtQty(x.qty) }, { key: 'u', label: '단위', w: 28, render: (x) => x.unit },
            { key: 'k', label: 'C', w: 14, render: () => 'D' }, { key: 'd', label: '납품일', w: 78, render: (x) => fmtDate(x.date, df) },
            { key: 'g', label: '자재 그룹', w: 66, render: (x) => x.matGroup }, { key: 'p', label: '플랜트', w: 80, render: () => plantName }, { key: 's', label: '저장 위치', w: 60, render: (x) => x.sloc ?? '' },
            { key: 'pg', label: 'PGr', w: 28, render: (x) => x.group }, { key: 'rq', label: '요청자', w: 66, render: (x) => x.requester ?? '' }, { key: 'tr', label: '추적 번호', w: 66, render: (x) => x.track ?? '' },
            { key: 'wv', label: '희망 공급업체', w: 80, render: () => '' }, { key: 'fv', label: '고정 공급업체', w: 80, render: (x) => x.supplier?.split(' ')[0] ?? '' }, { key: 'sp', label: 'SPlt', w: 30, render: () => '' }, { key: 'po', label: 'POrg', w: 34, render: (x) => x.porg ?? '' },
            { key: 'oa', label: '개괄 계약', w: 74, render: (x) => x.agreement ?? '' },
          ]} />
        </GSect>
        <GSect name="품목 상세" closed={<ItemPicker items={rows} value={item} onChange={setItem} />}>
          <ItemPicker items={rows} value={item} onChange={setItem} />
          <GTabs tabs={tabs} active={tab} onChange={setTab}>
            {tab === '자재 데이터' && <div className="g-cols"><div>
              <GField label="자재" open={open} value={r.material} w={150} /><GField label="자재 그룹" open={open} value={r.matGroup} w={80} /><GField label="공급업체 자재번호" open={open} value="" w={200} />
            </div><div><GField label="개정 레벨" open={open} value="" w={24} /><GField label="배치" open={open} value="" w={90} /></div></div>}
            {tab === '수량/일자' && <div className="g-cols"><div>
              <GField label="수량" open={open} value={fmtQty(r.qty)} w={110} align="right" suffix={r.unit} /><GField label="오더 수량" value={fmtQty(0)} w={110} align="right" suffix={r.unit} /><GField label="미결 수량" value={fmtQty(r.qty)} w={110} align="right" suffix={r.unit} />
            </div><div>
              <GField label="납품일" open={open} value={fmtDate(r.date, df)} w={84} /><GField label="요청일" value={fmtDate(todayIso(), df)} w={84} /><GField label="릴리스일" value={fmtDate(todayIso(), df)} w={84} /><GField label="계획된 납품 시간" open={open} value="" w={34} suffix="일" />
            </div><div><GCheck label="마감됨" checked={false} open={open} /><br /><GCheck label="고정" checked={false} open={open} /></div></div>}
            {tab === '평가' && <div><GField label="평가 단가" open={open} value={fmtNum(r.price)} w={110} align="right" suffix={<>{cur} / 1 {r.unit}</>} /><GField label="총액" value={fmtNum(r.price * r.qty)} w={110} align="right" suffix={cur} calc />
              <GCheck label="입고" checked open={open} /> <GCheck label="송장 수령" checked open={open} /></div>}
            {tab === '계정 지정' && <div className="g-cols"><div><GField label="계정 지정 범주" value={`${r.acct?.slice(0, 1) ?? ''} 코스트 센터`} w={130} help="acctAssign" /><GField label="G/L 계정" open={open} value={r.acct?.split('·')[2]?.trim() ?? ''} w={90} help="glAccount" /></div>
              <div><GField label="코스트 센터" open={open} value={r.acct?.split('·')[1]?.trim() ?? ''} w={90} help="costCenter" /><GField label="수령인" open={open} value="" w={110} /></div></div>}
            {tab === '공급처' && <div className="g-cols"><div>
              <GField label="개괄 계약" open={open} value={r.agreement ?? ''} w={90} /><GField label="고정 공급업체" open={open} value={r.supplier ?? ''} w={180} /><GField label="정보 레코드" open={open} value="" w={90} /><GField label="희망 공급업체" open={open} value="" w={90} />
            </div><div><GField label="구매 조직" open={open} value={r.porg ?? ''} w={44} /><GBtn>공급처 지정</GBtn></div></div>}
            {tab === '상태' && <div><GField label="처리 상태" value={done ? '저장됨, 처리되지 않음' : '아직 저장되지 않음'} w={180} /><GField label="보류 지시자" open={open} value="" w={150} /></div>}
            {tab === '담당자' && <div className="g-cols"><div><GField label="생성자" value={done ? 'PURCHASER' : ''} w={110} /><GField label="생성 지시자" value="실시간 생성 (직접)" w={140} /></div><div><GField label="구매 그룹" open={open} value={r.group} w={34} /><GField label="요청자" open={open} value={r.requester ?? ''} w={110} /></div></div>}
            {tab === '텍스트' && <GEditor types={['품목 텍스트', '품목 노트', '납품 텍스트', '자재 PO 텍스트']} text="" onChange={open ? () => undefined : undefined} />}
            {tab === '납품처 주소' && <div><GField label="이름" value={plantName} w={260} /><GField label="주소" open={open} value="" w={90} /><GField label="고객" open={open} value="" w={90} /></div>}
          </GTabs>
        </GSect>
        {message && <GStatus>{message}</GStatus>}
      </div>
    </GuiWindow>
  );
}

/* ================================================================= MIGO */
export interface MigoLine { key: string; text: string; material: string; matGroup?: string; qty: number; ordered: number; open: number; unit: string; sloc: string; acct?: string }
export function MigoScreen({ step, po, user, supplier, date, df, dn, setDn, rows, setQty, setSloc, ok, setOk, posted = [], plant, stock, onPost, message, warn, display, children }: {
  /** Display of a posted document (MB03): its number and year, the accounting documents behind tab 문서정보. */
  display?: { docNo: string; year: string; user: string; fi: ReactNode }; children?: ReactNode;
  step: StepDef; po: string; user: string; supplier: string; date: string; df: DateFormat; dn: string; setDn?: (v: string) => void; rows: MigoLine[];
  /** Missing setters = the document is already posted (display fields). */
  setQty?: (key: string, q: number) => void; setSloc?: (v: string) => void; ok: boolean; setOk?: (v: boolean) => void; posted?: string[]; plant: string;
  stock: { value: string; options: string[]; onChange?: (v: string) => void } | null; onPost?: () => void; message?: ReactNode; warn?: ReactNode;
}) {
  const acct = rows.some((r) => r.acct);
  const [tree, setTree] = useState(true);
  const [head, setHead] = useState('일반');
  const tabs = ['자재', '수량', '위치', '구매 오더 데이터', '파트너', ...(acct || display ? ['계정 지정'] : []), ...(display ? ['Nomination Details'] : [])];
  const [tab, setTab] = useState(display ? '자재' : acct ? '계정 지정' : '위치');
  const [fi, setFi] = useState(false);
  const [line, setLine] = useState(rows[0]?.key ?? '');
  const r = rows.find((x) => x.key === line) ?? rows[0];
  const edit = !!setQty;
  const i = r ? rows.indexOf(r) : 0;
  const cur = display?.docNo ?? po;
  if (display && fi) {
    return (
      <GuiWindow title="전표 조회: 데이터입력뷰" tcode="FB03" role={step.role} appToolbar={<><GBtn icon={G.detail} title="개별 항목 조회" /><GBtn icon={G.document} title="다른 전표" /><span className="g-sep" /><GBtn onClick={() => setFi(false)}>자재 문서</GBtn></>}>
        <div className="g-pad">{display.fi}</div>
      </GuiWindow>
    );
  }
  const my: [string, string[]][] = [['구매 오더', [po]], ['오더', []], ['SumJC(칸반)', []], ['예약', []], ['자재 문서', posted], ['보류 데이터', []]];
  return (
    <GuiWindow title={display ? `조회 자재 문서 ${display.docNo}` : `입고 구매 오더 ${po} - ${user}`} tcode={display ? 'MB03' : step.tcode} role={step.role} onSave={onPost} saveLabel="저장"
      appToolbar={<>
        <GBtn onClick={() => setTree(!tree)}>{tree ? '개요 숨기기' : '개요 표시'}</GBtn><span className="g-sep" /><GBtn icon={G.create} title="재시작" /><span className="g-sep" />
        <GBtn>보류</GBtn><GBtn disabled={!edit}>점검</GBtn><GBtn disabled={!onPost} onClick={onPost}>전기</GBtn><span className="g-sep" /><GBtn>도움말</GBtn>
      </>}>
      <div className="g-split" style={{ height: 'auto', minHeight: '100%' }}>
        {tree && <div style={{ flex: '0 0 146px' }}>
          <div className="g-icons"><GIcons items={[['expAll', '모두 확장'], ['colAll', '모두 축소'], ['trash', '삭제'], ['close', '개요 닫기', false, () => setTree(false)]]} /></div>
          <div className="g-tree g-tree-compact" style={{ margin: '4px 0 0' }}>
            <div className="g-editor-types" style={{ minHeight: 0, border: 0 }}><div>내 문서</div></div>
            {my.map(([k, docs]) => <div key={k} className="g-tree-kids"><GTreeRow depth={3} exp="open" open>{k}</GTreeRow>{(docs.length ? docs : ['공백']).map((d) => <GTreeRow key={d} depth={4} selected={d === cur}>{d}</GTreeRow>)}</div>)}
          </div>
        </div>}
        <div>
          <div className="g-po-head" style={{ gap: 6 }}>
            <select className="g-select" style={{ width: 140 }} aria-label="트랜잭션"><option>{display ? '조회' : '입고'}</option></select>
            <select className="g-select" style={{ width: 140 }} aria-label="참조 문서"><option>{display ? '자재 문서' : '구매 오더'}</option></select>
            <span className="g-inputwrap is-cur"><input className="g-input g-open g-mono" style={{ width: 88 }} value={cur} readOnly aria-label={display ? '자재 문서' : '구매 오더'} /></span>
            <input className={`g-input g-open ${display ? 'g-mono' : ''}`} style={{ width: display ? 40 : 34 }} value={display?.year ?? ''} readOnly aria-label={display ? '연도' : '품목'} />
            <GBtn icon={G.execute} title="실행" /><GBtn icon={G.find} title={display ? '자재 문서 찾기' : '구매 오더 찾기'} />{display ? <GBtn icon={G.columns} title="레이아웃" disabled /> : <GBtn icon={G.lights} title="신호등 범례" wide />}
            {!display && <><span>GR 입고</span><input className="g-input g-mono g-open" style={{ width: 34 }} value="101" readOnly aria-label="이동 유형" /><Help k="movementType" /></>}
          </div>
          <GSect name="헤더">
            <GTabs tabs={display ? ['일반', '공급업체', '파트너', '문서정보'] : ['일반', '공급업체']} icons={{ 파트너: G.persons }} active={head} onChange={setHead}>
              {head === '문서정보' && display ? <div className="g-cols"><div><GField label="생성자" value={display.user} w={130} lw={90} /><GField label="입력일" value={fmtDate(date, df)} w={84} lw={90} /></div><div><GBtn icon={G.document} onClick={() => setFi(true)}>FI 전표</GBtn></div></div>
                : head === '일반' ? <div className="g-cols">
                <div><GField label="증빙일" open={edit} value={fmtDate(date, df)} w={84} lw={90} /><GField label="전기일" open={edit} value={fmtDate(date, df)} w={84} lw={90} />
                  <div className="g-field"><span className="g-tree-icon">{G.print}</span><span className="g-gap" style={{ width: 18 }} /><input type="checkbox" className={edit ? '' : 'is-ro'} checked={false} readOnly aria-label="출력" /><select className="g-select" style={{ width: 130, marginLeft: 8 }} aria-label="출력 유형"><option>개별 전표</option></select></div></div>
                <div><GField label="납품서" value={dn} onChange={setDn} w={130} lw={100} help="deliveryNote" /><GField label="선하 증권" open={edit} value="" w={130} lw={100} /></div>
                <div><GField label="공급업체" value={supplier.replace(/^\d+ | \(\d+\)$/g, '')} w={170} lw={80} link /><GField label="헤더텍스트" open={edit} value="" w={170} lw={80} /></div>
              </div> : <GField label="공급업체" value={supplier} w={260} lw={90} />}
            </GTabs>
          </GSect>
          <div className={`g-migo-items ${display ? 'is-display' : ''}`}>
            <GTable noSel minRows={8} rows={rows} rowKey={(x) => x.key} selected={rows.length > 1 && r ? [r.key] : []} onSelect={setLine} columns={[
              { key: 'l', label: '라인', w: 34, btn: true, render: (x) => String(rows.indexOf(x) + 1) },
              { key: 'm', label: '자재 내역', w: 220, render: (x) => x.text },
              { key: 'ok', label: display ? '보…' : 'OK', w: 24, align: 'center', render: () => <span className="g-grid-chk"><input type="checkbox" aria-label={display ? '보류' : '품목 OK'} checked={ok && !display} disabled={!setOk} className={setOk ? '' : 'is-ro'} onChange={(e) => setOk?.(e.target.checked)} /></span> },
              { key: 'q', label: '수량(입력 단위)', w: 96, align: 'right', render: (x) => setQty ? <input className="g-cell-input r g-mono" aria-label="수량(입력 단위)" value={x.qty} onChange={(e) => setQty(x.key, Number(e.target.value) || 0)} /> : fmtQty(x.qty) },
              { key: 'u', label: 'EUn', w: 28, render: (x) => x.unit },
              { key: 's', label: '저장장소', w: 90, render: (x) => setSloc && !x.acct ? <input className="g-cell-input" aria-label="저장장소" value={x.sloc} onChange={(e) => setSloc(e.target.value)} /> : x.acct ? '' : x.sloc },
              ...(acct ? [{ key: 'a', label: '계정 지정', w: 140, render: (x: MigoLine) => x.acct ?? '' }] : []),
              ...(display ? [{ key: 'pc', label: '손익 센터', w: 70, render: () => (acct ? '' : 'YB111') }] : []),
              { key: 'w', label: 'WIP 배치', w: 70, render: () => '' }, { key: 'sg', label: '재고 세그먼트', w: 100, render: () => '' },
              ...(display ? ['시…', '시즌', '컬…', '테마'].map((l) => ({ key: l, label: l, w: 28, render: () => '' })) : []), { key: 'b', label: '배치', w: 70, render: () => '' }, { key: 'v', label: '평가 유형', w: 70, render: () => '' },
              { key: 'mv', label: '이…', w: 26, render: () => '101' }, { key: 'dr', label: '방', w: 14, render: () => '+' }, { key: 'st', label: '재고 유형', w: 90, render: () => (acct ? '' : stock?.value ?? '') }, { key: 'p', label: 'Plnt', w: 90, render: () => plant },
              ...(display ? [{ key: 'jit', label: 'JIT 요청 번호', w: 80, render: () => '' }] : []),
            ]} />
            <div className="g-icons"><GIcons items={[['sortAsc', '오름차순 정렬', !edit], ['sortDesc', '내림차순 정렬', !edit]]} /><span className="g-gap" /><input className="g-input g-open" style={{ width: 130 }} value="" readOnly aria-label="검색어" /><GIcons items={[['find', '찾기'], ['findNext', '다음 찾기']]} /><span className="g-gap" />
              {!display && <><GBtn icon={G.trash} disabled={!edit}>삭제</GBtn><GBtn icon={G.copy} disabled>내용</GBtn><span className="g-gap" /><GIcons items={[['plusBox', '품목 추가', true], ['docGo', '배분', !edit]]} /></>}</div>
          </div>
          {r && <GSect name="품목 상세">
            <GTabs tabs={tabs} active={tab} onChange={setTab}>
              {tab === '자재' && <div><GField label="자재" value={r.text} w={260} link suffix={<input className="g-input g-ro g-mono is-link" style={{ width: 200, marginLeft: 8 }} value={r.material} readOnly aria-label="자재 번호" />} help="material" /><GField label="공급업체 자재 번호" value="" w={200} /><div style={{ height: 18 }} /><GField label="자재 그룹" value={r.matGroup ?? ''} w={66} /></div>}
              {tab === 'Nomination Details' && <GField label="Nomination" value="" w={130} />}
              {tab === '수량' && <div className="g-cols"><div><GField label="수량(입력 단위)" value={fmtQty(r.qty)} w={110} align="right" suffix={r.unit} /><GField label="수량(SKU)" value={fmtQty(r.qty)} w={110} align="right" suffix={r.unit} /><GField label="납품서 수량" open={edit} value="" w={110} /></div>
                <div><GField label="오더 수량" value={fmtQty(r.ordered)} w={110} align="right" suffix={r.unit} /><GField label="미결 수량" value={fmtQty(r.open)} w={110} align="right" suffix={r.unit} calc /></div></div>}
              {tab === '위치' && <div className="g-cols"><div>
                <GField label="이동 유형" value="101" w={34} suffix="GR 입고" help="movementType" />
                <div className="g-field"><label style={{ width: 150 }}>재고 유형<Help k="stockType" /></label>{stock && <select className="g-select" style={{ width: 130 }} aria-label="재고 유형" value={stock.value} disabled={!stock.onChange} onChange={(e) => stock.onChange?.(e.target.value)}>{stock.options.map((o) => <option key={o}>{o}</option>)}</select>}</div>
                <GField label="플랜트" value={plant} w={150} /><GField label="저장장소" value={r.sloc} onChange={r.acct ? undefined : setSloc} w={60} help="sloc" />
              </div><div><GField label="입고처" open={edit} value="" w={110} lw={100} /><GField label="하역 지점" open={edit} value="" w={180} lw={100} /><GField label="텍스트" open={edit} value="" w={220} lw={100} /></div></div>}
              {tab === '구매 오더 데이터' && <div><GField label="구매 오더" value={po} w={90} suffix={<span className="g-mono">{r.key}</span>} /><GCheck label="납품 완료" checked={r.qty >= r.open} /></div>}
              {tab === '파트너' && <GField label="공급업체" value={supplier} w={260} />}
              {tab === '계정 지정' && <div><GField label="계정 지정 범주" value={acct ? 'K 코스트 센터' : ''} w={130} help="acctAssign" /><GField label="계정 지정" value={r.acct ?? ''} w={260} /></div>}
            </GTabs>
            <div className="g-icons"><GIcons items={[['prev', '이전 품목', i <= 0, () => setLine(rows[i - 1].key)], ['next', '다음 품목', i >= rows.length - 1, () => setLine(rows[i + 1].key)]]} /><span style={{ width: 130 }} />
              <span className="g-field"><label style={{ width: 74 }}>라인</label><input className="g-input g-open g-mono" style={{ width: 34, textAlign: 'right' }} value={i + 1} readOnly aria-label="라인" /></span><GBtn icon={G.treeCfg} title="라인으로 이동" /></div>
          </GSect>}
          {warn && <GStatus type="I">{warn}</GStatus>}
          {message && <GStatus>{message}</GStatus>}
        </div>
      </div>
      {children}
    </GuiWindow>
  );
}

/* ================================================================= MB90 */
/** MB90: selection screen, then the list of output requests of one material document. */
export function OutputScreen({ step, doc, rows, onPreview, onDoc, children }: {
  step: StepDef; doc: { docNo: string; year: string }; rows: { type: string; material: string }[]; onPreview: () => void; /** Jump to the material document. */ onDoc?: () => void; children?: ReactNode;
}) {
  const [list, setList] = useState(false);
  if (!list) {
    return (
      <GuiWindow title="자재이동에서 출력" tcode="MB90" role={step.role} selection appToolbar={<GBtn onClick={() => setList(true)}>실행 (F8)</GBtn>}>
        <div className="g-pad">
          <GGroup title="메시지"><GRange label="출력 유형" w={38} cur /><GRange label="전송매체" w={16} /><GRange label="정렬 순서" value="01" w={20} single /><GRange label="처리 모드" value="1" w={16} single /></GGroup>
          <div style={{ height: 24 }} />
          <GGroup title="자재 이동"><GRange label="자재 문서 연도" value={doc.year} w={38} single /><GRange label="자재 문서" value={doc.docNo} w={86} multi={false} /></GGroup>
        </div>
      </GuiWindow>
    );
  }
  return (
    <GuiWindow title="자재이동에서 출력" tcode="MB90" role={step.role}
      appToolbar={<><GBtn icon={G.selAll} title="모두 선택" /><GBtn icon={G.selNone} title="모두 선택 해제" /><span className="g-sep" /><GBtn onClick={onPreview}>인쇄 미리보기</GBtn><GBtn icon={G.execute}>출력 처리</GBtn>{onDoc && <GBtn icon={G.document} onClick={onDoc}>자재 문서</GBtn>}</>}>
      <div className="g-pad">
        <GTable alv rows={rows} rowKey={(r) => r.type + r.material} selected={rows.slice(0, 1).map((r) => r.type + r.material)} columns={[
          { key: 'st', label: '상태', w: 40, align: 'center', render: () => <GLight state="green" /> },
          { key: 'd', label: '자재 문서', w: 100, render: () => doc.docNo }, { key: 'y', label: '연도', w: 50, render: () => doc.year },
          { key: 't', label: '출력 유형', w: 200, render: (r) => r.type }, { key: 'm', label: '자재', w: 80, render: (r) => r.material }, { key: 'p', label: '프린터', w: 80, render: () => 'LP01' },
        ]} />
      </div>
      {children}
    </GuiWindow>
  );
}

/** Data entry view of an accounting document (FB03). */
export function FiDocument({ no, company, year, type, lines, cur, date, reference }: { no: string; company: string; year: string; type: string; lines: { key: string; pk: string; acc: string; text: string; amt: number; cc?: string }[]; cur: string; date: string; reference?: string }) {
  return <>
    <div className="g-row"><GField label="전표 번호" value={no} w={88} lw={80} /><GField label="회사 코드" value={company} w={40} lw={70} /><GField label="회계연도" value={year} w={40} lw={70} /><GField label="전표 유형" value={type} w={24} lw={70} /></div>
    <div className="g-row"><GField label="증빙일" value={date} w={88} lw={80} /><GField label="전기일" value={date} w={88} lw={70} /><GField label="참조" value={reference ?? ''} w={130} lw={50} /><GField label="통화" value={cur} w={40} lw={50} /></div>
    <GTable alv rows={lines} rowKey={(r) => r.key} columns={[
      { key: 'co', label: 'CoCd', w: 40, render: () => company }, { key: 'n', label: '품목', w: 34, align: 'right', render: (r) => String(lines.indexOf(r) + 1) }, { key: 'k', label: 'PK', w: 26, render: (r) => r.pk },
      { key: 'a', label: '계정', w: 80, render: (r) => r.acc }, { key: 't', label: '내역', w: 230, render: (r) => r.text }, { key: 'm', label: '금액', w: 100, align: 'right', render: (r) => gAmt(r.amt) }, { key: 'c', label: '통화', w: 36, render: () => cur },
      ...(lines.some((l) => l.cc) ? [{ key: 'cc', label: '코스트 센터', w: 80, render: (r: { cc?: string }) => r.cc ?? '' }] : []),
    ]} />
  </>;
}

/* ================================================================= MIRO */
export interface MiroLine { key: string; amount: number; qty: number; unit: string; poItem: string; text: string; taxCode: string }
export function MiroScreen({ step, company, cur, df, po, setPoRef, poRef, onApply, date, reference, setReference, gross, setGross, balance, ready, posted, supplier, payTerm, taxCode, lines, selected, onToggle, setAmount, setQty, onPost, onSim, message, below, children }: {
  step: StepDef; company: { code: string; name: string }; cur: string; df: DateFormat; po: string; poRef: string; setPoRef: (v: string) => void; onApply: () => void; date: string;
  reference: string; setReference?: (v: string) => void; gross: string; setGross?: (v: string) => void; balance: number; ready: boolean; posted: boolean;
  supplier: { no: string; name: string; city: string }; payTerm: { code: string; text: string }; taxCode: string; lines: MiroLine[]; selected: boolean; onToggle?: () => void;
  setAmount?: (v: number) => void; setQty?: (v: number) => void; onPost?: () => void; onSim?: () => void; message?: ReactNode; below?: ReactNode; children?: ReactNode;
}) {
  const [tab, setTab] = useState('기본데이터');
  const [ref, setRef] = useState('PO 참조');
  const open = !posted;
  const total = lines.reduce((a, l) => a + l.amount, 0);
  const light = posted ? 'green' : balance !== 0 || !ready ? 'red' : 'green';
  const pay = <><GField label="지급 조건" open={open} value={payTerm.code} w={44} lw={110} suffix={payTerm.text} help="paymentTerms" /></>;
  return (
    <GuiWindow title={`수령 송장 입력: 회사 코드 ${company.code}`} tcode={step.tcode} role={step.role} onSave={onPost} saveLabel="전기"
      appToolbar={<>
        <GBtn>PO 구조 표시</GBtn><GBtn>작업 리스트 표시</GBtn><span className="g-sep" /><GBtn icon={G.copy} title="다른 송장 문서" /><span className="g-sep" />
        <GBtn>보류</GBtn><GBtn disabled={!onSim} onClick={onSim}>시뮬레이션</GBtn><span className="g-sep" /><GBtn icon={G.warn} disabled={!lines.length}>메시지</GBtn><GBtn>도움말</GBtn><GBtn icon={G.coins}>NF</GBtn><GBtn>기준 값</GBtn>
      </>}>
      <div className="g-pad">
        <div className="g-row" style={{ alignItems: 'flex-start' }}>
          <div>
            <div className="g-field"><label style={{ width: 120 }}>트랜잭션</label><select className="g-select" style={{ width: 220 }} disabled={posted} aria-label="트랜잭션"><option>송장</option><option>대변 메모</option></select></div>
            <div className="g-field"><label style={{ width: 120 }}>차이 전기</label><select className="g-select" style={{ width: 220 }} disabled aria-label="차이 전기"><option>적용 불가능</option></select></div>
          </div>
          <div className="g-field" style={{ gap: 14 }}><GLight state={light} /><GField label="잔액" value={gAmt(posted ? 0 : balance)} w={130} lw={70} align="right" calc help="balance" suffix={<span className="g-mono">{cur}</span>} /></div>
        </div>
        <GSect name="송장 헤더">
          <div className="g-row" style={{ alignItems: 'stretch', flexWrap: 'nowrap', gap: 10 }}>
            <div style={{ flex: '0 1 580px', minWidth: 0 }}>
              <GTabs tabs={['기본데이터', '지급', '세부사항', '세금', '원천세', '연락처', '노트']} active={tab} onChange={setTab}>
                {tab === '기본데이터' && <>
                  <div className="g-row" style={{ flexWrap: 'nowrap' }}><GField label="송장 일자" open={open} value={fmtDate(date, df)} w={84} lw={110} required cur={open} /><GField label="참조" value={reference} onChange={setReference} w={130} lw={64} help="reference" /></div>
                  <GField label="전기일" open={open} value={fmtDate(date, df)} w={84} lw={110} />
                  <GField label="금액" value={gross} onChange={setGross} w={150} lw={110} align="right" required suffix={<input className={`g-input g-mono ${open ? 'g-open' : 'g-ro'}`} style={{ width: 46, marginLeft: 8 }} value={cur} readOnly aria-label="통화" />} help="grossAmount" />
                  <div style={{ paddingLeft: 180 }}><GCheck label="세금 계산" checked={false} open={open} /></div>
                  <div className="g-field"><label style={{ width: 110 }}>세액<Help k="taxCode" /></label><input className={`g-input g-mono ${open ? 'g-open' : 'g-ro'}`} style={{ width: 110, textAlign: 'right' }} value={posted ? '0.00' : ''} readOnly aria-label="세액" /><select className="g-select" style={{ width: 184, marginLeft: 12 }} disabled={posted} aria-label="세금 코드"><option>{`${taxCode} (0% 매입 부가가치세 비과세)`}</option></select></div>
                  <GField label="텍스트" open={open} value="" w={330} lw={110} />
                  {ready && pay}
                  <div className="g-field"><label style={{ width: 110 }}>회사 코드</label><span className="g-text">{company.code} {company.name}</span></div>
                </>}
                {tab === '지급' && <><GField label="기준일" open={open} value={fmtDate(date, df)} w={84} lw={110} />{pay}<GField label="지급 방법" open={open} value="" w={20} lw={110} /><GField label="지급 보류" open={open} value="지급을 위해 릴리스됨" w={170} lw={110} /></>}
                {tab === '세부사항' && <><GField label="예상 부대비용" open={open} value="" w={110} lw={110} suffix={cur} /><GField label="전표 유형" open={open} value="RE" w={34} lw={110} suffix="송장 - 총액" /><GField label="송장 발행처" open={open} value={ready ? `${supplier.no} ${supplier.name}` : ''} w={240} lw={110} /><GField label="지정" open={open} value="" w={150} lw={110} /><GField label="헤더텍스트" open={open} value="" w={220} lw={110} /></>}
                {tab === '세금' && <GTable minRows={3} rows={lines.length ? [1] : []} rowKey={() => 't'} columns={[
                  { key: 'a', label: '세액', w: 110, align: 'right', render: () => '0.00' }, { key: 'c', label: '세금 코드', w: 180, render: () => `${taxCode} (0% 매입 부가가치세)` }, { key: 'b', label: '세금 기준 금액', w: 120, align: 'right', render: () => fmtNum(total) }]} />}
                {tab === '원천세' && <GTable minRows={3} rows={[] as number[]} rowKey={String} columns={[{ key: 'n', label: '원천세 유형 이름', w: 180, render: () => '' }, { key: 'c', label: '원천세 코드', w: 90, render: () => '' }, { key: 'b', label: '원천세 기준 금액', w: 120, render: () => '' }, { key: 'a', label: '원천세액', w: 100, render: () => '' }]} />}
                {tab === '연락처' && <><GField label="회계담당자" value="" w={180} lw={110} /><GField label="전화" value="" w={150} lw={110} /><GField label="전자메일" value="" w={240} lw={110} /></>}
                {tab === '노트' && <GEditor types={['송장 노트']} text="" onChange={open ? () => undefined : undefined} />}
              </GTabs>
            </div>
            {(ready || posted) && <div className="g-vendor-box" style={{ marginTop: 20, flex: '0 1 320px', minWidth: 190 }}>
              <b>공급업체 {supplier.no.padStart(10, '0')}</b>
              <div className="g-vendor-top"><span>Company<br />{supplier.name}<br />Hauptstraße 12<br />10115 {supplier.city}</span><GBtn icon={G.hier} title="공급업체 조회" wide /></div>
              <div className="g-vendor-top"><GBtn icon={G.calc} title="전화" disabled /><GBtn icon={G.calendar} title="팩스" /><i /></div><GBtn icon={G.mail} title="은행 세부사항" />
              <div className="g-vendor-top"><input className="g-input g-ro" value="" readOnly aria-label="은행 계정" /><GBtn icon={G.columns} title="미결 항목">OI</GBtn></div>
            </div>}
          </div>
        </GSect>
        <div style={{ paddingLeft: 26 }}>
          <GTabs tabs={['PO 참조', 'G/L 계정', '계약 참조']} active={ref} onChange={setRef}>
            {ref === 'PO 참조' ? <>
              <div className="g-po-head" style={{ gap: 8, marginBottom: 4 }}>
                <select className="g-select" style={{ width: 190 }} aria-label="참조 범주"><option>구매 오더/일정 계약</option><option>납품서</option></select>
                <input className={`g-input g-mono ${posted ? 'g-ro' : ''}`} style={{ width: 88 }} value={poRef} onChange={(e) => setPoRef(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && onApply()} readOnly={posted} aria-label="구매 오더" />
                <input className="g-input g-open" style={{ width: 46 }} value="" readOnly aria-label="품목" />
                <GBtn icon={G.apply} title="적용" wide onClick={onApply} disabled={posted} /><GBtn icon={G.moreRef} title="추가 참조" wide />
                <span className="g-miro-layout"><select className="g-select" style={{ width: 216 }} aria-label="품목 유형"><option>상품/서비스 품목 + 계획 납품 비용</option><option>상품/서비스 품목</option><option>계획 납품 비용</option></select>
                  <span className="g-field"><label style={{ width: 90 }}>레이아웃</label><select className="g-select" style={{ width: 180 }} aria-label="레이아웃"><option>모든 정보</option></select></span></span>
              </div>
              <GTable minRows={9} rows={lines} rowKey={(l) => l.key} selected={selected ? lines.map((l) => l.key) : []} onSelect={onToggle} columns={[
                { key: 'i', label: '품목', w: 40, align: 'right', render: (l) => String(lines.indexOf(l) + 1) },
                { key: 'a', label: '금액', w: 100, align: 'right', render: (l) => setAmount ? <input className="g-cell-input r g-mono" aria-label="금액" value={l.amount} onClick={(e) => e.stopPropagation()} onChange={(e) => setAmount(Number(e.target.value) || 0)} /> : fmtNum(l.amount) },
                { key: 'q', label: '수량', w: 80, align: 'right', render: (l) => setQty ? <input className="g-cell-input r g-mono" aria-label="수량" value={l.qty} onClick={(e) => e.stopPropagation()} onChange={(e) => setQty(Number(e.target.value) || 0)} /> : fmtQty(l.qty) },
                { key: 'u', label: '오…', w: 24, render: (l) => l.unit },
                { key: 'ok', label: G.check, w: 22, align: 'center', render: () => <span className="g-grid-chk"><input type="checkbox" checked={selected || posted} className={posted ? 'is-ro' : ''} readOnly aria-label="품목 반영" /></span> },
                { key: 'po', label: '구매 오더', w: 80, render: () => <u className="g-mono">{po}</u> }, { key: 'it', label: '품목', w: 40, render: (l) => l.poItem }, { key: 't', label: 'PO 텍스트', w: 220, render: (l) => l.text }, { key: 'c', label: '개괄 계약', w: 70, render: () => '' },
                { key: 'u1', label: '통합…', w: 34, render: () => '' }, { key: 'u2', label: '통합…', w: 34, render: () => '' }, { key: 'cn', label: '계약…', w: 34, align: 'right', render: () => '0' }, { key: 'ct', label: '계약 품목 또는 서비스 텍스트', w: 180, render: () => '' }, { key: 'sv', label: '서비스 선택', w: 80, render: () => '' },
                { key: 'tc', label: '세금 코드', w: 64, render: (l) => `${l.taxCode} ()` }, { key: 'nd', label: '할인 없음', w: 56, align: 'center', render: () => <span className="g-grid-chk"><input type="checkbox" checked={false} className={posted ? 'is-ro' : ''} readOnly aria-label="할인 없음" /></span> }, { key: 'aa', label: 'A', w: 16, render: () => '' }, { key: 'as', label: '계정 지정', w: 70, render: () => '' },
              ]} />
              <div className="g-icons" style={{ marginTop: 8 }}><GIcons items={[['selAll', '모두 선택', false, onToggle && !selected ? onToggle : undefined], ['selNone', '모두 선택 해제', false, onToggle && selected ? onToggle : undefined], ['refresh', '새로고침'], null, ['sortAsc', '오름차순 정렬'], ['sortDesc', '내림차순 정렬']]} />
                <span className="g-gap" /><GField label="품목" open value="" w={50} lw={50} suffix={<GBtn icon={G.treeCfg} title="품목으로 이동" />} /><GField label="검색어" open value="" w={120} lw={60} /><GIcons items={[['find', '찾기'], ['findNext', '다음 찾기'], null, ['calc', '합계']]} /><input className="g-input g-ro g-mono" style={{ width: 34, marginLeft: 8, textAlign: 'right' }} value={selected || posted ? lines.length : 0} readOnly aria-label="선택된 품목" /><span className="g-mono" style={{ marginLeft: 4 }}>/ {lines.length}</span><span style={{ marginLeft: 8 }}>품목</span></div>
            </> : <div className="g-dim">{ref === 'G/L 계정' ? <GTable edit={open} minRows={5} rows={[] as number[]} rowKey={String} columns={['G/L 계정', '내역', 'D/C', '전표 통화 금액', '세금 코드', '코스트 센터'].map((l) => ({ key: l, label: l, w: 100, render: () => '' }))} /> : <GField label="계약" open value="" w={90} />}</div>}
          </GTabs>
          {below}
        </div>
        {message && <GStatus>{message}</GStatus>}
      </div>
      {children}
    </GuiWindow>
  );
}
