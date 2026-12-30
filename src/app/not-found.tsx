import Link from 'next/link'
export default function NotFound() { return <main id="main" className="wrap page"><div><h1>이 주소에는 객석이 없습니다</h1><p className="lead">관객이 바뀌면서 그 책의 답이 12편보다 적어졌거나, 주소가 잘렸을 수 있습니다.</p></div><div className="row"><Link className="btn lamp" href="/books">열려 있는 책 보기</Link> <Link href="/">오늘의 책으로 가기</Link></div></main> }
