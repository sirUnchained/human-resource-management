import { createParamDecorator, ExecutionContext } from "@nestjs/common";

export const GetUserData = createParamDecorator((data, context: ExecutionContext) => {
    const request = context.switchToHttp().getRequest();
    return request.user;
});
