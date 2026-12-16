import { createParamDecorator, ExecutionContext } from "@nestjs/common";

export const user = createParamDecorator((data, context: ExecutionContext) => {
    const request = context.switchToHttp().getRequest();
    return request.user;
})