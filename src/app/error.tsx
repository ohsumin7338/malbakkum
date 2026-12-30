'use client'
export default function ErrorPage({ reset }: { reset: () => void }) { return <main id="main" className="wrap page"><div><h1>객석 문이 열리지 않았습니다</h1><p className="lead">측정 자료를 읽거나 그리다가 오류가 났습니다. 다시 열면 같은 객석이 나옵니다. 쓰던 대본은 이 화면에만 있어서 사라졌을 수 있습니다.</p></div><div className="row"><button className="btn lamp" onClick={reset}>다시 열기</button> <a href="/data">자료 상태 보기</a></div></main> }
