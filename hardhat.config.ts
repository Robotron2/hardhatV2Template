import { HardhatUserConfig } from "hardhat/config"
import "@nomicfoundation/hardhat-toolbox"
import * as dotenv from "dotenv"
import "@typechain/hardhat"

dotenv.config()

const config: HardhatUserConfig = {
	solidity: "0.8.30",
	networks: {
		lisk: {
			url: process.env.LISK_URL!,
			accounts: [process.env.PRIVATE_KEY!],
		},
		hardhat: {
			forking: {
				url: process.env.MAINNET_RPC_URL!,
				// blockNumber: 19000000,
			},
		},
	},
}

export default config

//to run script - npx hardhat run script/addLiquidity.ts --network hardhat
//to run test - npx hardhat test
//to run test v2 - npx hardhat test --network hardhat
