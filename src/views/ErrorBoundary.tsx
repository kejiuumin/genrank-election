import { Component, type ReactNode } from 'react';

/** 한 화면이 깨져도 방송 전체가 꺼지지 않게 */
/** 경로가 바뀌면 key로 새로 만들어 오류 상태가 풀린다 */
export default class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  componentDidCatch(error: Error) {
    console.error('[개표방송] 화면 오류', error);
  }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="state" role="alert">
        <div>
          <p>이 화면을 그리다 문제가 생겼습니다. 방송 사고 죄송합니다.</p>
          <p>
            <a className="btn" href="#/">처음으로</a>{' '}
            <button className="btn ghost" onClick={() => location.reload()}>
              새로 고침
            </button>
          </p>
        </div>
      </div>
    );
  }
}
