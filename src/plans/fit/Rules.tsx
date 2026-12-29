import { PLAN } from '../../plan'

export function Rules() {
  return (
    <>
      <section className="card rules">
        <div className="card-title">RIR i progresja</div>
        <p>
          <b>RIR</b> – powtórzenia w zapasie. Cel w każdej serii: 2–3. Nie trenuj do upadku mięśniowego.
        </p>
        <p>
          <b>Progresja</b> – zacznij od dolnego zakresu powtórzeń i stopniowo je dokładaj. Gdy we wszystkich seriach osiągniesz górny zakres
          i zapiszesz RIR co najmniej 2, aplikacja pokaże znacznik <span className="pill good inline">{PLAN.progression.upLabel}</span>. To
          sugestia, nie obowiązek.
        </p>
        <p>
          <b>Ćwiczenia bez obciążenia</b> – po osiągnięciu zakresu skup się na wolniejszym, dokładniejszym ruchu.
        </p>
        <p>
          <b>Na nogę / na stronę</b> – jedna seria to praca obu stron. Wpisz liczbę powtórzeń jednej strony; jeśli strony się różnią, wpisz
          słabszą.
        </p>
      </section>

      <section className="card rules">
        <div className="card-title">Przerwy i tempo</div>
        <dl className="tempo">
          <div>
            <dt>Solo</dt>
            <dd>90 s między seriami</dd>
          </div>
          <div>
            <dt>Dwuseria</dt>
            <dd>15–30 s między ćwiczeniami, 90 s między rundami</dd>
          </div>
          <div>
            <dt>Bloki</dt>
            <dd>60–90 s przed kolejnym blokiem</dd>
          </div>
          <div>
            <dt>Tempo</dt>
            <dd>opuszczaj ciężar 2–3 s, bez szarpania i zrywów; brzuch i rotacje w pełni kontrolowane</dd>
          </div>
        </dl>
      </section>

      <section className="card rules">
        <div className="card-title">Technika</div>
        <p>Trzymaj głowę w naturalnym ustawieniu, w przedłużeniu kręgosłupa.</p>
        <p>Przy wiosłowaniu trzymaj barki nisko – nie unoś ich do uszu.</p>
        <p>Korzystaj z oparcia i podparcia tułowia wszędzie tam, gdzie daje je maszyna.</p>
        <p>W rotacjach pracuj w niewielkim, kontrolowanym zakresie.</p>
        <p>W ćwiczeniach brzucha w leżeniu głowa zostaje na podłożu.</p>
      </section>

      <section className="card rules">
        <div className="card-title">Kiedy przerwać</div>
        <p>
          Przerwij ćwiczenie przy bólu karku, drętwieniu, mrowieniu, osłabieniu ręki lub nogi, zawrotach głowy albo innym niepokojącym objawie.
        </p>
        <p>
          <b>Jeśli objawy neurologiczne nawracają, przed dalszym treningiem potrzebna jest ocena lekarska.</b> Plan ma charakter ogólny i nie
          zastępuje porady medycznej.
        </p>
      </section>

      <section className="card rules">
        <div className="card-title">Przebieg – 8 tygodni</div>
        <p>Dwa treningi w tygodniu, A i B na zmianę, po 40–45 minut. Każdy zaczyna się krótką rozgrzewką, której nie zapisujesz.</p>
        <p>Tydzień 1 to start od dolnego zakresu, tygodnie 2–7 to spokojna progresja, a tydzień 8 – podsumowanie.</p>
      </section>
    </>
  )
}
