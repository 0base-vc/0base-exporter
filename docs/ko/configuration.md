# 설정 레퍼런스

## FireBAM 원본 메트릭

`CHAIN=solana` 또는 `CHAIN=solana-testnet`에서
`FIREBAM_METRICS_URL=http://validator-host:27770/metrics`를 선택적으로 지정합니다.
기존 Solana `BLOCKCHAIN` 설정도 지원합니다. Solana RPC 수집과 독립적으로
매 요청마다 4초 제한으로 원본을 수집합니다. Snapshot, replay, `bam_*`,
`pack_bam_*`를 포함한 이름, label, HELP/TYPE, counter, histogram을 유지합니다.
BAM tile을 기동 시 활성화하여 `bam_enabled`가 노출되어야 합니다.

`solana_firebam_metrics_up`은 이번 수집 성공이면 1, 실패하면 0입니다.
`bam_healthy`와 의미가 다르며 실패 시 이전 성공 값을 재사용하지 않습니다.
미설정 시 기존 출력과 필수 환경변수는 바뀌지 않습니다.

FireBAM은 기존 stale fallback이 있는 `EXISTING_METRICS_URL` 대신 이 옵션을
사용하세요. 두 설정에 같은 정규화 URL이 있으면 기존 merge에서 제외합니다.
같은 원본을 서로 다른 별칭으로 중복 등록하거나 exporter를 가리키지 마세요.

동일 서버에서는 exporter `PORT=27771`, FireBAM `27770`을 사용합니다.
Kubernetes에서는 exporter의 27770을 유지하고 원격 validator 주소를 지정합니다.
Pod의 localhost는 원격 validator가 아닙니다. 서버 방화벽에서 실제 cluster
egress IP의 TCP 27770을 허용합니다. 수집에 키파일이나 SSH 접근은 필요 없습니다.
[env 예제](../../examples/env/firebam.env)를 참고하세요.

수집 장애는 `solana_firebam_metrics_up == 0`, BAM 상태는 `bam_healthy`로
구분합니다. 기동 중이거나 unstaked identity이면 BAM 연결이 없을 수 있으며,
stream 정상만으로 leader 작업 수신을 보장하지 않습니다.

## Collector 선택

- 권장 방식: `CHAIN=<collector-id>`
- 레거시 호환: `BLOCKCHAIN=./availables/<module>.ts` 또는 Node가 해석할 수 있는 module specifier

둘 다 있으면 `CHAIN`이 우선합니다.

등록된 레거시 `BLOCKCHAIN` 경로는 대응하는 `CHAIN` 항목으로 매핑됩니다. 등록되지 않은 값도 하위 호환성을 위해 동적으로 로드하므로, custom collector는 기존 module path나 package specifier를 계속 사용할 수 있습니다. 단, 호환되는 collector class를 export해야 합니다.

## 핵심 변수

| 변수                   | 필요 조건           | 설명                                             |
| ---------------------- | ------------------- | ------------------------------------------------ |
| `PORT`                 | 선택                | 기본값은 `27770`                                 |
| `CHAIN`                | 권장                | registry 기반 collector id                       |
| `BLOCKCHAIN`           | 레거시              | 경로 기반 선택자                                 |
| `API_URL`              | Cosmos / hybrid     | REST API base URL                                |
| `RPC_URL`              | Solana, 일부 Cosmos | non-Solana에서는 기본값 `http://localhost:26657` |
| `EVM_API_URL`          | EVM / hybrid        | JSON-RPC base URL                                |
| `EXISTING_METRICS_URL` | 선택                | 합쳐서 노출할 Prometheus endpoint 목록           |
| `ENABLE_PROM_PERF`     | 선택                | 내부 gauge timing 계측 활성화                    |

`ritual-testnet`에서는 `API_URL`에 Ritual CL JSON-RPC endpoint를 넣고,
`EVM_API_URL`에 Ritual EL JSON-RPC endpoint를 넣습니다.
`EXISTING_METRICS_URL`에는 exporter `/metrics` 응답에 함께 합칠 EL/CL
Prometheus endpoint를 넣습니다.

## Push Chain Donut 테스트넷

`CHAIN=push-testnet`, `API_URL`에는 Cosmos REST endpoint, `RPC_URL`에는
CometBFT endpoint, `ADDRESS`에는 Push account, `VALIDATOR`에는 Push valoper
주소를 지정합니다. 공통 Cosmos v1 profile을 사용하므로 기존
`tendermint_*` metric 이름과 label을 유지합니다. 표준 bank, account, staking,
distribution, governance 및 CometBFT validator endpoint를 호출합니다.
Push 금액은 `DECIMAL_PLACES`와 관계없이 18자리로 처리합니다. denom이 없는
unbonding balance에는 `upc` label을 사용하고, rewards는 표준 응답의 최상위
`total` field에서 읽습니다. `PUSH_REFERENCE_RPC_URL`을 지정하면 local과
reference `/status` 및 같은 높이의 `app_hash`를 비교합니다. 결과
`push_validator_*` health metric은 Cosmos metric과 같은 `/metrics` 응답에
포함됩니다. `push`, `testnet/push`, `BLOCKCHAIN=./availables/testnet/push.ts`
alias도 계속 사용할 수 있습니다.

## Pharos 메인넷 staking 보상

`CHAIN=pharos`, Pharos 메인넷 JSON-RPC endpoint인 `EVM_API_URL`, 하나 이상의
validator pool ID(`bytes32` hex)를 쉼표로 구분한 `VALIDATOR`를 지정한다.
공개 endpoint 예시는 `https://rpc.pharos.xyz`다. collector는 contract에서 pool별
owner를 조회한 뒤 해당 owner의 미청구 보상과 commission rate를 읽는다. 보상 단위는
PROS이며 validator commission과 owner의 자기 stake 보상이 합산된다. contract view는
두 항목을 따로 제공하지 않는다. chain 읽기만 수행하며 claim transaction은 보내지 않는다.
[환경 예시](../../examples/env/pharos.env)를 참고한다.

`pharos_validator_owner_unclaimed_rewards_pros`,
`pharos_validator_commission_rate_percent`,
`pharos_validator_unclaimed_rewards_available` 지표를 내보내며 모두 `pool_id`로
label한다. availability가 0이면 해당 pool의 보상과 수수료율 sample은 생략한다.

## 주소 의미

| 계열         | 주소 필드 | validator 필드 |
| ------------ | --------- | -------------- |
| Cosmos / EVM | `ADDRESS` | `VALIDATOR`    |
| Solana       | `VOTE`    | `IDENTITY`     |

여러 값은 쉼표로 구분합니다.

하위 호환성을 위해 런타임은 여전히 `VOTE`를 `ADDRESS`보다, `IDENTITY`를 `VALIDATOR`보다 먼저 확인합니다. 새 배포에서는 위 표의 계열별 필드를 권장하며, 두 alias를 동시에 설정하면 레거시 값이 이긴다는 점을 명시적으로 의도해야 합니다.

Pharos는 EVM 예외로 `VALIDATOR`에 staking pool ID를 지정하며 `ADDRESS`는 사용하지 않는다.

## Solana 메인넷 current epoch 메트릭

`solana` collector는 current epoch의 slot, fee, tip income 데이터를 `https://whoearns.live`에서 읽습니다. indexer가 유효한 숫자를 반환하면 numeric metric을 노출하고, 완성도는 `solana_slots_available`, `solana_income_available`, `solana_validator_epoch_current`, `solana_validator_epoch_final` 같은 boolean gauge로 별도 노출합니다.

수입은 Solana RPC block data에서 계산한 base fee, priority fee, on-chain Jito tip 기준입니다. `solana_mev_fees_total_sol`은 `solana_block_tips_total_sol`의 호환 alias로 유지되며, 더 이상 Jito Kobe payout 값을 의미하지 않습니다.

## Limonata 테스트넷

`CHAIN=limonata-testnet`, `API_URL`(Cosmos REST), `RPC_URL`(CometBFT),
`ADDRESS`(cosmos 계정), `VALIDATOR`(cosmosvaloper 주소)를 지정한다.
기존 `BLOCKCHAIN=./availables/testnet/limonata.js` 경로도 지원한다.
`EXISTING_METRICS_URL`로 네이티브 Prometheus 메트릭을 병합한다.
aLIMO는 18자리로 고정 환산하며 `DECIMAL_PLACES` 설정은 적용하지 않는다.

Cosmos 공통 수집기를 재사용해 잔액·위임·언본딩·보상·커미션·계정 sequence,
본딩 순위·staking 설정·투표 중 제안을 수집한다. 기존 `tendermint_*` 이름을
유지하고 금액은 LIMO 단위다(denom 라벨은 `aLIMO`). 순위 0은 본딩 목록에
없음을 뜻한다. 순위는 처음 256명 기준이며 현재 테스트넷 정원은 100명이다.

`limonata_*`로 RPC/REST/피어/validator 조회 성공 여부와 높이·블록 시각·동기화,
투표 파워·피어 수·본딩·jailed·총 LIMO stake를 추가한다.
실패 시 이전 성공값을 재사용하지 않으며 일부 Cosmos 요청 실패는
`limonata_cosmos_up=0`으로 표시한다. 미등록 validator 조회 실패를 unbonded로
단정하지 않는다. 네이티브 메트릭의 공통 이름 변환(`cometbft` → `tendermint`)을
유지한다. 순위를 DKG 위원회 편입으로 간주하거나 운영 점수를 추정하지 않는다.

Limonata 금액은 aLIMO만 수집한다. 선택 native endpoint 장애는 체인 메트릭을 유지하고 `limonata_native_metrics_up=0`으로 표시한다.

## SphereNet 테스트넷

`CHAIN=spherenet-testnet`과 `RPC_URL`, 하나 이상의 vote account 주소인 `VOTE`를
설정한다. `IDENTITY`는 호환성을 위해 선택적으로 받을 수 있지만 collector는
설정값으로 필터링하지 않고 RPC가 반환한 identity를 label로 사용한다.
`GENESIS_HASH`, `SHRED_VERSION`은 SphereNet 운영자가 제공한 검증 값일 때만
선택적으로 설정한다. collector는 설정한 RPC에서 `getHealth`, `getSlot`,
`getEpochInfo`, `getIdentity`, `getVersion`, `getGenesisHash`, `getClusterNodes`,
`getVoteAccounts`만 호출하며 Solana mainnet indexer를 조회하지 않는다.
`spherenet_cluster_node_count`는 `getClusterNodes`가 반환한 클러스터 멤버 수이며
직접 연결된 peer 수가 아니다. 설정한 vote account가 없으면 unavailable로 두고,
delinquent 계정은 `spherenet_validator_active=0`으로 명시한다.

## HashKinetics 테스트넷

`CHAIN=hashkinetics-testnet`, `RPC_URL=http://127.0.0.1:26000`을 설정한다.
`RPC_URL`은 필수이며 Tendermint 기본 포트를 사용하지 않는다. 선택 항목인
`API_URL=https://rpc.hashkinetics.org`는 동기화 비교용 기준 노드다.
`VALIDATOR`에는 `validator.json`의 공개 `root_pk` 바이트를 96자리 hex로 넣는다.
개인키나 회전하는 consensus 주소를 넣지 않는다. 공개 루트는 키 회전 뒤에도 유지된다.
`BLOCKCHAIN=./availables/testnet/hashkinetics.js`도 지원한다.
[환경 예시](../../examples/env/hashkinetics-testnet.env)를 참고한다.

로컬 `hk_chainInfo`, `hk_getValidators`, 선택적인 기준 노드 `hk_chainInfo`와
앞선 노드의 `hk_getBlock` 최대 1회를 호출한다. 호출 제한은 각 4초이며 동시
스크레이프는 수집을 공유한다. 실패 시 이전 성공값을 재사용하지 않는 `postFresh`를
사용하며 기존 collector의 fallback 동작은 변경하지 않는다.

추가 지표는 `hashkinetics_` 접두사를 사용한다.

- 상태: `rpc_up`, `validator_query_up`, `reference_rpc_up`,
  `reference_network_match`, `app_hash_check_up`.
- 동기화: `latest_block_height`, `peer_count`, `last_progress_time_seconds`,
  `reference_block_height`, `sync_lag_blocks`, `catching_up` (20블록 초과 지연),
  동일 높이 비교 결과 `app_hash_match`.
- 로컬 밸리데이터 집합: `active_validators`, `total_voting_power`, `quorum_power`,
  `validator_active`, `validator_voting_power`, `validator_epoch`.
- 서명 키: `signer_remaining`, `signer_capacity`, `signer_remaining_ratio`,
  `signer_epoch`. 프로세스: `node_rss_bytes`, `node_uptime_seconds`,
  `verifier_init_milliseconds`. 버전: `network_info{chain_id,version}` (값 1).

조회 불가 항목은 0이나 inactive로 위장하지 않고 생략한다. 로컬 validator set을
정상 조회했을 때만 미등록 observer를 `validator_active=0`으로 표시한다.
등록 여부는 로컬 높이 기준이므로 동기화 상태와 함께 해석한다. 기준 노드 미설정/실패
시 비교 지표를 생략한다. 진행 시간은 exporter가 높이 변화를 관측한 시각이며 재시작
시 초기화된다. 체인 블록 시각은 합성된 값이므로 실제 시간으로 취급하지 않는다.
기준 조회 실패는 fork가 아니다. 지갑 잔고·커미션·미서명 지표를 임의로 만들지 않는다.
기존 지표 계약은 변경하지 않는다.

Limonata 수집은 native endpoint를 포함한 모든 요청에 하나의 4초 제한을 공유한다. native endpoint 일부가 실패해도 정상 응답 지표는 유지하며 `limonata_native_metrics_up=0`으로 표시한다.

## Marinade bid 기준값

`solana_marinade_min_effective_bid_sol`은 최신 공식 Marinade scoring 결과를
사용하며 `commission="5", mev_commission="10"`과
`commission="5", mev_commission="0"`을 각각 제공합니다. 단위는 위임된 1,000 SOL당
에포크별 SOL입니다. `solana_marinade_bid_reference_epoch`은 원본 결과의 에포크이며,
기준값을 구할 수 없으면 `NaN`입니다.
이는 마지막 발표 경매의 기준값이며 다음 경매 예측이나 검증인의 온체인 수수료
설정이 아닙니다. Grafana 수익 추정의 스테이킹·MEV 수수료는 검증인별로 별도 설정해야 합니다.

위임을 받은 검증인 중 최소 총 수익 공유값을 낙찰 기준으로 사용하고, 같은 에포크의
수익 공유값과 수수료율에서 원래 inflation·MEV 보상값을 복원합니다. 상위 API의
검증인 credit 데이터가 없으면 실패하는 Marinade SDK 재실행에는 의존하지 않습니다.
scoring 데이터가 없거나 유효하지 않으면 bid를 0으로 표시하지 않습니다.

마이그레이션: bid 메트릭의 이름과 label은 유지하지만, 새로 시뮬레이션한 경매 대신
마지막 발표 경매를 의미합니다. 대시보드와 경보의 기준값은 원본 에포크와 함께
해석해야 합니다. 설정된 모든 vote 계정에 두 수수료 시나리오를 제공하므로,
시나리오 전체의 최댓값을 쓰지 말고 `vote`, `commission`, `mev_commission`을
명시적으로 필터링해야 합니다.

### 실시간 PSR bid 알림

위의 발표된 scoring 기준값을 현재 bid 부족 경보로 사용하면 안 됩니다.
현재 bid가 과거 스냅샷 기준값보다 낮아도 PSR의 실시간 경매에서는 통과할 수 있습니다.
collector는 공식 Marinade SDK 0.6.7로 API 입력을 새로 읽어 경매를 계산합니다.
credits가 null인 Alpenglow 환경에서는 vote reward를 사용합니다.

- `solana_marinade_live_bid_sol`: 실시간 계산에 사용한 static bid.
- `solana_marinade_live_min_bid_sol`: 같은 계산의 낙찰 총수익에서 bid 외 수익을 뺀 값, 최솟값 0.
- `solana_marinade_live_bid_margin_sol`: 총 수익 공유값에서 낙찰 총수익을 뺀 값. 음수면 실시간 가격 미달.
- `solana_marinade_live_auction_up`: 성공한 계산이 있고 180초 미만일 때만 1.
- `solana_marinade_live_auction_timestamp_seconds`: 마지막 계산 성공 시각. 최초 성공 전에는 0.
- `solana_marinade_live_auction_epoch`: 실시간 계산의 에포크. 사용할 수 없으면 NaN.

앞의 세 지표는 SDK의 실제 적용 수수료를 `vote`, `commission`, `mev_commission`
label로 제공합니다. bid 외 수익은 inflation·MEV와 공유된 block reward를 포함합니다.
가격을 통과해도 위임을 보장하지 않습니다. max stake wanted, bond, 집중도, 재위임
우선순위 등은 별도 조건이며, 이 지표는 페널티 경보가 아닙니다.

60초마다 한 번씩 백그라운드에서 계산하며 전체 네트워크 작업의 제한은 20초입니다.
Prometheus scrape를 기다리게 하지 않습니다. 실패하거나 180초 이상 오래되면 실시간
bid 지표를 제거하고 availability를 0으로 표시합니다. 발표된 과거 기준으로 대체하지 않습니다.
알림 쿼리는 margin과 함께 availability 및 timestamp 경과 시간을 확인해야 합니다.
영문 설정 문서의 PromQL 예제를 참고하고 모든 지표에 동일한 배포 selector를 적용하세요.

마이그레이션: 발표 기준선은 참고 표시로 남기고 bid 부족 알림은 실시간 margin으로
바꾸세요. 예를 들어 부동소수점 오차를 허용해 -0.000000001 미만이 5분 지속될 때
경고합니다. 데이터 없음은 margin 0이 아니며 조회 오류를 bid 부족으로 알리면 안 됩니다.
exporter와 대시보드를 별도로 배포할 때는 새 실시간 지표를 확인할 때까지 bid 알림을
일시정지하고, 정상 수집을 확인한 뒤 재개하세요.

## IceRoot 테스트넷

`CHAIN=iceroot-testnet`, `API_URL=http://127.0.0.1:17669`.

Heartwood relay의 `POST /api/network/status`에서 체인 ID와 genesis 해시를 확인한다. `iceroot_relay_` 지표는 RPC 상태, 동기화 여부, 현재·목표·확정 높이를 제공한다. 확인에 실패하면 `iceroot_relay_rpc_up 0`만 반환한다.

## Mersennet 테스트넷

`CHAIN=mersennet-testnet`, `API_URL=http://127.0.0.1:8545`.

로컬 EVM JSON-RPC에 배치 요청을 보낸다. `mersennet_` 지표로 RPC 상태, 높이, 피어 수, 노드 신원의 활성 세트 포함 여부, bench 상태와 epoch별 누락·제안 수를 확인한다. 응답에 없는 검증인 지표는 생략한다. 호스트 네트워크에서는 `METRICS_ADDRESS`에 수집기가 수신할 로컬 IP를 지정한다.

## FLOP 테스트넷

`CHAIN=flop-testnet`, `RPC_URL`(로컬 Substrate HTTP RPC), `API_URL`(비공개 DA worker 기본 주소), `VALIDATOR`(네트워크 SS58 계정)를 사용한다. 이 수집기에는 선택 의존성 `@polkadot/api@17.0.2`가 필요하다. 개발 의존성을 포함한 소스 빌드에는 이미 들어 있다.

테스트넷 genesis를 확인하고 같은 확정 블록에서 활성 명단, 대기열, 현재·다음 세션, 세션 키와 스폰서 지분(FLOP, 소수점 18자리)을 조회한다. 명단 포함 여부만으로 실제 서명 여부를 판단할 수 없다. 노드, 상태 조회, DA 장애를 `flop_rpc_up`, `flop_validator_state_up`, `flop_da_up`으로 구분하며 실패한 항목의 값은 생략한다. DA worker의 `/health`와 외부 포트 연결은 별도로 확인한다.
