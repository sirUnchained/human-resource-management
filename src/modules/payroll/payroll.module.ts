import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { User } from "../auth/entity/user.entity.js";
import { Payroll } from "./entity/payroll.entity.js";
import { PayrollManagerService } from "./services/payroll-manager.service.js";
import { PayrollManagerController } from "./controllers/payroll-manager.controller.js";

@Module({
    imports: [TypeOrmModule.forFeature([User, Payroll])],
    controllers: [PayrollManagerController],
    providers: [PayrollManagerService]
})
export class PayRollModule { }