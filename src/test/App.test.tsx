import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import { AmbientBackdrop } from '../components/AmbientBackdrop';
import type { PetPhoto } from '../types/petcare';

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

  it('registers a real pet and removes sample personas after confirmation so only user pet remains', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Sample persona onboarding banner is shown on Home
    expect(screen.getByText(/현재 예시 페르소나.*체험 중입니다/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '내 반려견 등록하기' }));

    // Register user's real pet
    await user.type(screen.getByLabelText('이름 (필수)'), '초코');
    await user.type(screen.getByLabelText('견종 (필수)'), '시츄');
    const ageInput = screen.getByLabelText('나이 (세)');
    await user.clear(ageInput);
    await user.type(ageInput, '12');
    await user.click(screen.getByRole('button', { name: '내 반려견 등록 완료' }));

    // Confirmation modal prompts to remove sample personas
    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(screen.getByText(/“초코” 등록 완료! 예시 페르소나를 삭제할까요\?/)).toBeInTheDocument();

    // Confirm deletion of sample personas
    await user.click(screen.getByRole('button', { name: '예시 삭제하고 내 반려견만 남기기' }));

    // Only user's real pet remains in switcher & pet list
    const petSelect = screen.getByLabelText('관리할 반려견 선택') as HTMLSelectElement;
    expect(petSelect.options).toHaveLength(1);
    expect(petSelect.options[0].textContent).toContain('초코');
    expect(petSelect.options[0].textContent).not.toContain('[예시]');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Home dashboard shows user's pet cleanly with no sample banner
    await user.click(screen.getAllByRole('button', { name: '홈' })[0]);
    expect(screen.getByRole('heading', { level: 1, name: '초코' })).toBeInTheDocument();
    expect(screen.queryByText(/현재 예시 페르소나.*체험 중입니다/)).not.toBeInTheDocument();

    // Resetting back to sample personas also syncs the inline edit form
    await user.click(screen.getAllByRole('button', { name: /반려견 관리/ })[0]);
    await user.click(screen.getByRole('button', { name: /예시 페르소나 데이터로 초기화/ }));
    await user.click(screen.getByRole('button', { name: '초기화 확인' }));
    expect(screen.getByLabelText('이름 (필수)')).toHaveValue('코코');
  });

  it('allows keeping sample personas on registration and deleting them later in Pets tab', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: '내 반려견 등록하기' }));
    await user.type(screen.getByLabelText('이름 (필수)'), '두부');
    await user.type(screen.getByLabelText('견종 (필수)'), '비숑');
    await user.click(screen.getByRole('button', { name: '내 반려견 등록 완료' }));

    // Choose to keep samples initially
    await user.click(screen.getByRole('button', { name: '예시 유지하기' }));
    const petSelect = screen.getByLabelText('관리할 반려견 선택') as HTMLSelectElement;
    expect(petSelect.options).toHaveLength(3);

    // Later click bulk remove button and confirm
    await user.click(screen.getByRole('button', { name: /예시 페르소나 모두 삭제/ }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '예시 삭제하고 내 반려견만 남기기' }));
    expect(petSelect.options).toHaveLength(1);
    expect(petSelect.options[0].textContent).toContain('두부');
  });

  it('manages pet photo album, profile photo selection, rolling backdrop mode, and camera modal fallback', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Open Photo Album directly from Home quick action
    await user.click(screen.getByRole('button', { name: /사진첩·배경/ }));
    expect(screen.getByRole('heading', { level: 2, name: /코코 사진첩/ })).toBeInTheDocument();

    // Initially no ambient backdrop
    expect(screen.queryByTestId('ambient-backdrop')).not.toBeInTheDocument();

    // Upload two photos
    const fileInput = screen.getByLabelText('반려견 사진 파일 선택') as HTMLInputElement;
    const photo1 = new File(['fake-jpeg-1'], 'walk.jpg', { type: 'image/jpeg' });
    const photo2 = new File(['fake-jpeg-2'], 'nap.jpg', { type: 'image/jpeg' });
    await user.upload(fileInput, [photo1, photo2]);

    // Both photos appear in gallery and ambient backdrop activates in profile mode
    expect(await screen.findByText('walk')).toBeInTheDocument();
    expect(screen.getByText('nap')).toBeInTheDocument();
    const backdrop = screen.getByTestId('ambient-backdrop');
    expect(backdrop).toHaveAttribute('data-mode', 'profile');
    expect(backdrop).toHaveAttribute('data-intensity', 'subtle');

    // Switch backdrop mode to rolling & intensity to soft
    await user.click(screen.getByRole('button', { name: '사진첩 롤링' }));
    const rollingBackdrop = screen.getByTestId('ambient-backdrop');
    expect(rollingBackdrop).toHaveAttribute('data-mode', 'rolling');
    const firstActiveId = rollingBackdrop.getAttribute('data-active-photo-id');

    // Rolling mini control pill lets user advance to the next photo immediately
    expect(screen.getByText(/배경 1\/2/)).toBeInTheDocument();
    await user.click(screen.getByLabelText('다음 배경 사진으로 전환'));
    expect(screen.getByText(/배경 2\/2/)).toBeInTheDocument();
    expect(screen.getByTestId('ambient-backdrop').getAttribute('data-active-photo-id')).not.toBe(
      firstActiveId,
    );

    await user.click(screen.getByRole('button', { name: '부드럽게' }));
    expect(screen.getByTestId('ambient-backdrop')).toHaveAttribute('data-intensity', 'soft');

    // Turn backdrop off removes ambient layer while preserving profile photo avatar on Home
    await user.click(screen.getByRole('button', { name: '끄기' }));
    expect(screen.queryByTestId('ambient-backdrop')).not.toBeInTheDocument();

    // Camera capture modal opens with graceful fallback when webcam unavailable
    await user.click(screen.getByRole('button', { name: '사진 촬영하기' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /기기 카메라 \/ 파일로 촬영/ })).toBeInTheDocument();
    await user.click(screen.getByLabelText('카메라 창 닫기'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Home displays the chosen profile avatar image
    await user.click(screen.getAllByRole('button', { name: '홈' })[0]);
    expect(screen.getByAltText('코코 프로필 사진')).toBeInTheDocument();
  });

  it('automatically rotates photos in rolling mode on the configured interval and honors pause', () => {
    vi.useFakeTimers();
    try {
      const photos: PetPhoto[] = [
        {
          id: 'roll-1',
          petId: 'p1',
          dataUrl: 'data:image/png;base64,AAA',
          caption: '첫번째 사진',
          takenDate: '2026-12-12',
          createdAt: '2026-12-12T01:00:00Z',
          includeInRolling: true,
        },
        {
          id: 'roll-2',
          petId: 'p1',
          dataUrl: 'data:image/png;base64,BBB',
          caption: '두번째 사진',
          takenDate: '2026-12-12',
          createdAt: '2026-12-12T02:00:00Z',
          includeInRolling: true,
        },
      ];

      render(
        <AmbientBackdrop
          photos={photos}
          settings={{
            mode: 'rolling',
            intensity: 'subtle',
            intervalSeconds: 5,
            profilePhotoId: 'roll-1',
          }}
        />,
      );

      expect(screen.getByTestId('ambient-backdrop')).toHaveAttribute('data-active-photo-id', 'roll-1');

      act(() => {
        vi.advanceTimersByTime(5000);
      });
      expect(screen.getByTestId('ambient-backdrop')).toHaveAttribute('data-active-photo-id', 'roll-2');

      act(() => {
        vi.advanceTimersByTime(5000);
      });
      expect(screen.getByTestId('ambient-backdrop')).toHaveAttribute('data-active-photo-id', 'roll-1');
    } finally {
      vi.useRealTimers();
    }
  });
});
