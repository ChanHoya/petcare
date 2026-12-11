import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';

// Mock ResizeObserver required by Recharts ResponsiveContainer in jsdom
class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

beforeEach(() => {
  window.localStorage.clear();
  window.history.replaceState({}, '', '/');
  globalThis.ResizeObserver = ResizeObserverMock as unknown as typeof ResizeObserver;
  window.scrollTo = vi.fn();
});

describe('PetCare App end-to-end user journeys', () => {
  it('renders Coco (17yo Toy Poodle) dashboard and switches to Bori (9yo Maltese)', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByRole('heading', { level: 1, name: '코코' })).toBeInTheDocument();
    expect(screen.getByText('2단계 · 주의 필요')).toBeInTheDocument();

    const petSelect = screen.getByLabelText('관리할 반려견 선택');
    await user.selectOptions(petSelect, 'pet-bori-9');

    expect(screen.getByRole('heading', { level: 1, name: '보리' })).toBeInTheDocument();
    expect(screen.getByText('1단계 · 일반 관찰')).toBeInTheDocument();
  });

  it('saves a natural-language quick log from Home dashboard', async () => {
    const user = userEvent.setup();
    render(<App />);

    const input = screen.getByLabelText('오늘 반려견 상태 자연어 입력');
    await user.type(input, '오늘 새벽에 시계방향으로 2번 돌았고 소변 실수 1번 했어');

    expect(screen.getByText(/선회 2회/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '자동 분류 저장' }));

    expect(
      screen.getByText(/일일 건강기록과 이상행동 기록에 자동으로 정리해 저장했습니다/),
    ).toBeInTheDocument();
  });

  it('navigates Care Content Hub: filters diseases, checks home environment, and saves QOL', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getAllByRole('button', { name: /케어 백과/ })[0]);
    expect(
      screen.getByRole('heading', { level: 1, name: /애완·노견 케어 백과 & 생활고충 허브/ }),
    ).toBeInTheDocument();

    // Search disease encyclopedia
    const search = screen.getByLabelText('질환명, 증상, 생활고충 검색');
    await user.type(search, '슬개골');
    expect(screen.getByText(/슬개골 탈구·퇴행성 관절염/)).toBeInTheDocument();

    // Life challenges sub-tab
    await user.clear(search);
    await user.click(screen.getByRole('button', { name: '생활고충 해결' }));
    expect(
      screen.getAllByText(/밤마다 깨서 돌아다니고 낑낑거려요/).length,
    ).toBeGreaterThanOrEqual(2);

    // Home environment checklist sub-tab
    await user.click(screen.getByRole('button', { name: '주거환경 체크' }));
    expect(screen.getByText(/환경 안전 점수/)).toBeInTheDocument();

    // Emergency & HHHHHMM QOL sub-tab
    await user.click(screen.getByRole('button', { name: '응급·삶의 질' }));
    expect(screen.getByText(/응급 상황 6대 골든타임 대처 매뉴얼/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '삶의 질(HHHHHMM) 평가 저장하기' }));
    expect(screen.getByText(/삶의 질\(HHHHHMM\) 평가.*저장했습니다/)).toBeInTheDocument();
  });

  it('records manual SRR BPM and supports AI health consultation + printable Vet Report', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Go to Record -> SRR
    await user.click(screen.getAllByRole('button', { name: /건강·증상 기록/ })[0]);
    await user.click(screen.getByRole('button', { name: '호흡수(SRR)' }));
    const manualInput = screen.getByLabelText('또는 직접 분당 호흡수 입력 (회/분)');
    await user.type(manualInput, '26');
    await user.click(screen.getByRole('button', { name: /호흡수 기록 저장/ }));
    expect(screen.getByText(/안정시 호흡수 26회\/분을 저장했습니다/)).toBeInTheDocument();

    // Go to Analysis & AI Consultation
    await user.click(screen.getAllByRole('button', { name: /분석·AI상담/ })[0]);
    const chatInput = screen.getByLabelText('반려견 건강 질문 입력');
    await user.type(chatInput, '물을 갑자기 많이 마시고 소변 실수가 늘었어요');
    await user.click(screen.getByRole('button', { name: '질문하기' }));
    expect(screen.getByText(/병원 진료 시 수의사에게 물어볼 질문/)).toBeInTheDocument();

    // Go to Hospital & Vet Report
    await user.click(screen.getAllByRole('button', { name: /병원·리포트/ })[0]);
    expect(screen.getByText(/펫케어 \(PetCare\) 수의사 제출용 건강 요약 리포트/)).toBeInTheDocument();
    expect(screen.getByText(/노령견 9대 기초 상태 평가/)).toBeInTheDocument();
  });
});
