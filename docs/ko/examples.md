# 예제

## Prometheus scrape 설정

```yaml
scrape_configs:
  - job_name: 0base-exporter
    static_configs:
      - targets: ["127.0.0.1:27770"]
```

## Cosmos 예제

env 템플릿: [`examples/env/tendermint-v1.env`](../../examples/env/tendermint-v1.env)

```bash
CHAIN=tendermint-v1 \
API_URL=https://lcd.example.com \
RPC_URL=https://rpc.example.com \
ADDRESS=cosmos1delegator \
VALIDATOR=cosmosvaloper1validator \
npm start
```

## SphereNet 테스트넷 예제

env 템플릿: [`examples/env/spherenet-testnet.env`](../../examples/env/spherenet-testnet.env)

```bash
CHAIN=spherenet-testnet \
RPC_URL=https://api.test.sphere.net \
VOTE=Vote111111111111111111111111111111111111111 \
IDENTITY=Identity1111111111111111111111111111111111 \
GENESIS_HASH=9ZbRXYQ8kxmaWddozFNxu7dtV6KmfVbfXXQFaQQn8CLH \
SHRED_VERSION=30454 \
npm start
```

## Push Chain Donut 테스트넷 예제

env 템플릿: [`examples/env/push-testnet.env`](../../examples/env/push-testnet.env)

```bash
CHAIN=push-testnet \
API_URL=http://127.0.0.1:1317 \
RPC_URL=http://127.0.0.1:26657 \
ADDRESS=push1youraddress \
VALIDATOR=pushvaloper1yourvalidator \
PUSH_REFERENCE_RPC_URL=https://rpc-testnet-donut-node1.push.org \
npm start
```

## Solana 예제

env 템플릿: [`examples/env/solana.env`](../../examples/env/solana.env)

```bash
CHAIN=solana \
RPC_URL=https://api.mainnet-beta.solana.com \
ADDRESS=Wallet1111111111111111111111111111111111111 \
VOTE=Vote111111111111111111111111111111111111111 \
IDENTITY=Identity1111111111111111111111111111111 \
npm start
```

## EVM / hybrid 예제

env 템플릿: [`examples/env/berachain.env`](../../examples/env/berachain.env)

```bash
CHAIN=berachain \
API_URL=https://rest.example.com \
EVM_API_URL=https://rpc.example.com \
ADDRESS=0x1234...,0xabcd... \
VALIDATOR=0xvalidator \
ALCHEMY_API_KEY=your-key \
npm start
```

## Pharos 메인넷 예제

env 템플릿: [`examples/env/pharos.env`](../../examples/env/pharos.env)

```bash
CHAIN=pharos \
EVM_API_URL=https://rpc.pharos.xyz \
VALIDATOR=0x<64자리-hex-validator-pool-id> \
npm start
```

`VALIDATOR`에는 쉼표로 구분한 pool ID를 여러 개 지정할 수 있다. exporter는
pool owner를 조회하고 해당 owner의 미청구 commission 및 자기 stake 보상 합계를
PROS 단위로 내보낸다.

## Ritual testnet 예제

env 템플릿: [`examples/env/ritual-testnet.env`](../../examples/env/ritual-testnet.env)

```bash
CHAIN=ritual-testnet \
API_URL=http://ritual-testnet:3030 \
EVM_API_URL=http://ritual-testnet:8545 \
ADDRESS=0xFBF57F6b80578F4918684BAbB5dA70Fac504bdB3 \
VALIDATOR=0xd819a8df40351384466db487458d0b9091c697fd198b05a8729f892c251ae82f \
EXISTING_METRICS_URL=http://ritual-testnet:9001/metrics,http://ritual-testnet:9090/metrics \
npm start
```

`API_URL`은 Ritual CL JSON-RPC, `EVM_API_URL`은 EL JSON-RPC를 가리킵니다.
`EXISTING_METRICS_URL`에 EL/CL Prometheus endpoint를 넣으면 exporter의
`/metrics` 응답에 함께 병합됩니다.

## Limonata

See [Limonata configuration](./configuration.md#limonata-테스트넷) and `examples/env/limonata-testnet.env`.

## HashKinetics

[환경 예시](../../examples/env/hashkinetics-testnet.env)와 [설정 및 지표 의미](./configuration.md#hashkinetics-테스트넷)를 참고한다.

## IceRoot 테스트넷

```sh
CHAIN=iceroot-testnet API_URL=http://127.0.0.1:17669 npm start
```

## Mersennet 테스트넷

```sh
CHAIN=mersennet-testnet API_URL=http://127.0.0.1:8545 npm start
```

## FLOP testnet

```sh
CHAIN=flop-testnet RPC_URL=http://127.0.0.1:9944 API_URL=http://127.0.0.1:7000 VALIDATOR="$SS58_ACCOUNT" npm start
```
