async function loginRequest({ mobile, password, role }) {
    const result = await apiRequest({
        url: '/auth/login',
        method: 'POST',
        body: { mobile, password, role }
    });

    return result;
}