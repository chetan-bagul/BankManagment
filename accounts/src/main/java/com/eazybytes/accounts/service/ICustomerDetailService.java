package com.eazybytes.accounts.service;

import com.eazybytes.accounts.dto.CustomerDetailsDto;

public interface ICustomerDetailService {
    CustomerDetailsDto getCustomerDetails(String mobileNumber,String correlationId);
}
