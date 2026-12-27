import Link from 'next/link'
export default function NotFound() {
  return (
    <main id="main" className="wrap page">
      <div><h1>이 주소의 문제는 지금 없습니다</h1><p className="lead">측정 판이 바뀌었거나 주소가 잘렸을 수 있습니다. 비슷한 문제로 몰래 바꿔 보여 드리지 않습니다.</p></div>
      <div className="row"><Link className="btn" href="/">최신 문제로 시작하기</Link><Link className="btn line" href="/category/content-books">이번 주 문제 고르기</Link></div>
    </main>
  )
}
