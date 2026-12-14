/** Phase 0 – SAP Fiori Launchpad (space "구매") with the Procurement Overview Page / SAP Easy Access menu. */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDemo, netValue } from '../store';
import { FioriShell } from '../components/fiori/Fiori';
import { ProcurementOverview } from '../components/fiori/Overview';
import { fmtShort } from '../components/fiori/Charts';
import { LaunchpadFiori as Launchpad, LaunchpadGui as EasyAccess, type MenuNode, type Spaces } from '../scenarios/shared/launchpad';
import type { StepProps } from './types';

function useSpaces(openOvp: () => void): Spaces {
  const s = useDemo();
  const c = s.config;
  const pr = s.prStatus === 'Open' ? 3 : 2;
  const total = 18840 + (s.poStatus === 'None' ? 0 : netValue(c));
  return {
    구매: [
      {
        section: '빠른 액세스',
        tiles: [
          { title: '조달 개요', sub: '', icon: 'newspaper', onClick: openOvp },
          { title: '구매 요청 처리', sub: "이전 명칭 '구매 요청 관리'", icon: 'cart', to: 'process-pr', kpi: pr, foot: '미결' },
          { title: '구매 오더 관리', sub: '', icon: 'sales-document', to: 'create-po' },
          { title: '구매 오더 품목 모니터', sub: '', icon: 'monitor-payments', to: 'monitor-po', kpi: 2, foot: '기한 초과' },
          { title: '내 수신함', sub: '모든 항목', icon: 'inbox', to: 'approve-po', kpi: s.poStatus === 'Pending Approval' ? 1 : 0, foot: '작업' },
          { title: '공급업체 확인 모니터', sub: '', icon: 'customer-and-supplier', kpi: 4, foot: '확인 보류' },
          { title: '내 구매 문서 항목', sub: '프로페셔널', icon: 'my-view' },
        ],
      },
      {
        section: '인사이트',
        tiles: [
          { title: '기한 초과 구매 오더 품목', sub: '개수 및 금액', icon: '', to: 'monitor-po', kpi: 2, kpiState: 'neg', bars: [{ label: '기한 초과 항목 수', value: '2', pct: 100 }, { label: '미결 구매 오더 정가', value: `4,150 ${c.currency}`, pct: 62 }] },
          { title: '구매 오더 금액 및 일정 계약 금액', sub: '전년도 시작 이후', icon: '', kpi: fmtShort(total).replace(/[만억]$/, ''), unit: `만 ${c.currency}`, bars: [
            { label: 'Domestic 10 Supplier 1', value: `7,480 ${c.currency}`, pct: 100 }, { label: 'Domestic 10 Supplier 2', value: `6,100 ${c.currency}`, pct: 82 }, { label: 'Domestic DE Supplier 3', value: `1,680 ${c.currency}`, pct: 22 }] },
          { title: '자재 가격 차이', sub: '', icon: 'vertical-bar-chart' },
        ],
      },
    ],
    '재고 처리': [
      {
        section: '빠른 액세스',
        tiles: [
          { title: '구매 문서의 입고 전기', sub: '', icon: 'shipping-status', to: 'post-gr' },
          { title: '자재 문서 개요', sub: '', icon: 'documents', to: 'gr-detail' },
          { title: '재고 - 단일 자재', sub: '', icon: 'product' },
          { title: '재고 관리', sub: '', icon: 'inventory' },
        ],
      },
    ],
    '채무 - 조달': [
      {
        section: '빠른 액세스',
        tiles: [
          { title: '공급업체 송장 생성', sub: '', icon: 'receipt', to: 'create-invoice' },
          { title: '공급업체 송장 리스트', sub: '', icon: 'customer-financial-fact-sheet', to: 'display-invoice', kpi: s.invoiceStatus === 'Posted' ? 1 : 0, foot: '오늘' },
          { title: '입고/송장 수령 임시 계정 유지보수', sub: 'MR11', icon: 'accounting-document-verification', to: 'clear-grir' },
        ],
      },
    ],
  };
}

export function LaunchpadFiori({ step }: StepProps) {
  const nav = useNavigate();
  const [ovp, setOvp] = useState(false);
  const spaces = useSpaces(() => setOvp(true));
  if (ovp) {
    return (
      <FioriShell title="조달 개요" role={step.role} onBack={() => setOvp(false)}>
        <ProcurementOverview onOpen={(a) => nav(a === 'pr' ? '/step/process-pr' : '/step/monitor-po')} />
      </FioriShell>
    );
  }
  return <Launchpad step={step} spaces={spaces} />;
}

const T = (tcode: string, label: string, to?: string): MenuNode => ({ id: tcode, label, tcode, to });
/** Filed into the folders of the real SAP menu by transaction code (see shared/launchpad). */
const TREE: MenuNode[] = [
  T('SBWP', '비즈니스 워크플레이스', 'approve-po'),
  T('ME21N', '공급업체/공급 플랜트 지정', 'create-po'), T('ME22N', '변경', 'change-po'), T('ME23N', '조회', 'preview-po'), T('ME2M', '자재별', 'monitor-po'), T('ME2L', '공급업체별'), T('ME2N', '구매 오더 번호별'),
  T('ME51N', '생성'), T('ME52N', '변경'), T('ME53N', '조회'), T('ME57', '지정 및 처리', 'process-pr'),
  T('MIGO', '재고 이동(입고)', 'post-gr'), T('MB03', '자재 문서 조회', 'gr-detail'), T('MB90', '자재 문서 출력 처리', 'gr-slip'),
  T('MIRO', '송장 입력', 'create-invoice'), T('MIR4', '송장 문서 조회', 'display-invoice'), T('MR11', 'GR/IR 임시 계정 유지보수', 'clear-grir'),
];

export const LaunchpadGui = ({ step }: StepProps) => <EasyAccess step={step} tree={TREE} hint={<>트랜잭션을 두 번 클릭하거나 명령 필드에 트랜잭션 코드(예: <b>ME21N</b>, <b>MIGO</b>, <b>MIRO</b>)를 입력하고 Enter를 누르십시오.</>} />;
