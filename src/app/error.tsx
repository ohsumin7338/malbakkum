'use client'
export default function ErrorPage({ reset }: { reset: () => void }) {
  return <main id="main" className="wrap page"><div><h1>화면을 그리다 멈췄습니다</h1><p className="lead">쓴 문장은 이 화면에만 있었기 때문에 사라졌을 수 있습니다. 다시 열면 같은 문제가 나옵니다.</p></div><div><button className="btn" onClick={reset}>다시 열기</button></div></main>
}
